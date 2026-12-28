import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { guidance, knowledgeTask } from '../index.ts';

function fixture(t: TestContext) {
  const base = mkdtempSync(join(realpathSync(tmpdir()), 'pi-knowledge-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const repo = join(base, 'orders');
  const automation = join(base, 'browser tests');
  const engineering = join(base, 'engineering');
  const system = join(base, 'system');
  mkdirSync(join(repo, '.git'), { recursive: true });
  mkdirSync(join(repo, 'src'));
  mkdirSync(automation);
  writeFileSync(join(automation, '.git'), 'gitdir: /elsewhere');
  const env = { PI_ENGINEERING_DIR: engineering, PI_SYSTEM_DIR: system };
  return { base, repo, automation, engineering, system, env };
}

function index(dir: string) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'INDEX.md'), 'PRIVATE');
}

test('system discovery is optional and supplies a read-only pointer, not the document', t => {
  const { repo, system, engineering } = fixture(t);
  index(engineering);
  assert.doesNotMatch(guidance(repo)!, /cross-repository/);
  assert.match(guidance(repo, engineering, system)!, /System knowledge unavailable/);
  assert.match(guidance(repo, engineering, 'relative')!, /read shared standards/);
  index(system);
  const text = guidance(repo, engineering, system)!;
  assert.ok(text.includes(join(system, 'INDEX.md')));
  assert.match(text, /cross-repository work only/);
  assert.match(text, /Do not edit/);
  assert.doesNotMatch(text, /PRIVATE/);
});

test('initialize from the current checkout and explicitly listed roots without writing files', t => {
  const { repo, automation, engineering, system, env } = fixture(t);
  const task = knowledgeTask(join(repo, 'src'), 'init system "../../browser tests"', env);
  assert.ok(task.includes(JSON.stringify([repo, automation])));
  assert.ok(task.includes(system));
  assert.match(task, /Robot Framework or Playwright/);
  assert.match(task, /Do not prune/);
  assert.equal(existsSync(system), false);
  mkdirSync(engineering);
  const standards = knowledgeTask(repo, 'init engineering', env);
  assert.ok(standards.includes(engineering));
  assert.match(standards, /Observed/);
  assert.doesNotMatch(standards, /browser tests/);
  assert.equal(existsSync(join(engineering, 'INDEX.md')), false);
});

test('init never targets an existing index and update does not bootstrap', t => {
  const { repo, env, system } = fixture(t);
  assert.throws(() => knowledgeTask(repo, 'update system', env), /init system/);
  assert.throws(() => knowledgeTask(repo, 'update project', env), /project docs/);
  index(system);
  assert.throws(() => knowledgeTask(repo, 'init system', env), /update system/);
  assert.throws(() => knowledgeTask(repo, 'init engineering', {}), /PI_ENGINEERING_DIR/);
  assert.throws(() => knowledgeTask(repo, 'init system', {}), /PI_SYSTEM_DIR/);
});

test('only explicit prune authorizes removal of disproved claims and never files or history', t => {
  const { repo, system, engineering, env } = fixture(t);
  for (const [scope, dir] of [['project', join(repo, 'docs/memory')], ['system', system], ['engineering', engineering]]) {
    index(dir);
    const normal = knowledgeTask(repo, `update ${scope}`, env);
    assert.match(normal, /Do not prune/);
    assert.ok(normal.includes(dir));
    const task = knowledgeTask(repo, `update ${scope} --prune`, env);
    assert.match(task, /directly disproved/);
    assert.match(task, /Do not delete files/);
    assert.match(task, /Preserve decisions, incidents/);
    assert.match(task, /Missing sources or age alone prove nothing/);
    assert.doesNotMatch(task, /PRIVATE/);
  }
});

test('reject malformed commands, implicit workspace scans, linked paths and overlapping layers', t => {
  const { base, repo, system, engineering, env } = fixture(t);
  for (const args of ['', 'init', 'init project', 'init system --prune', 'update all', 'update system --force', 'init system "../browser tests', 'init system ..', 'init system src']) {
    assert.throws(() => knowledgeTask(repo, args, env), args);
  }
  assert.throws(() => knowledgeTask(base, 'init system', env), /Git checkout/);
  for (const path of ['../system', '/', repo, base, join(repo, 'notes'), engineering, join(base, 'bad\npath')]) {
    assert.throws(() => knowledgeTask(repo, 'init system', { ...env, PI_SYSTEM_DIR: path }), path);
  }
  mkdirSync(engineering);
  symlinkSync(engineering, system);
  assert.throws(() => knowledgeTask(repo, 'init system', env), /Unsafe/);
  assert.throws(() => knowledgeTask(repo, 'init system', { ...env, PI_SYSTEM_DIR: join(system, 'sub') }), /Unsafe/);
  symlinkSync(join(repo, 'missing'), join(engineering, 'INDEX.md'));
  assert.throws(() => knowledgeTask(repo, 'init engineering', env), /Unsafe/);
  symlinkSync(engineering, join(repo, 'docs'));
  assert.throws(() => knowledgeTask(repo, 'update project', env), /No usable/);
});
