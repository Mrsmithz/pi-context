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
  const engineering = join(base, 'engineering');
  const system = join(base, 'system');
  mkdirSync(join(repo, '.git'), { recursive: true });
  mkdirSync(join(repo, 'src'));
  const env = { PI_ENGINEERING_DIR: engineering, PI_SYSTEM_DIR: system };
  return { base, repo, engineering, system, env };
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

test('init takes a free-form request from a source subdirectory without resolving prose as paths', t => {
  const { repo, engineering, system, env } = fixture(t);
  const request = 'Trace "checkout retries" in  order-service.\nInclude Playwright from ../browser tests.';
  const task = knowledgeTask(join(repo, 'src'), `init system ${request}`, env);
  assert.ok(task.includes(request));
  assert.ok(task.includes(repo));
  assert.ok(task.includes(system));
  assert.match(task, /Robot Framework or Playwright/);
  assert.match(task, /Do not prune/);
  assert.equal(existsSync(system), false);
  mkdirSync(engineering);
  const standards = knowledgeTask(repo, 'init engineering Explain this team’s CI conventions.', env);
  assert.match(standards, /Explain this team’s CI conventions\./);
  assert.ok(standards.includes(engineering));
  assert.match(standards, /Observed/);
  assert.doesNotMatch(standards, /browser tests/);
  assert.equal(existsSync(join(engineering, 'INDEX.md')), false);
});

test('only shared commands load their own optional structure and example', t => {
  const { repo, engineering, system, env } = fixture(t);
  const engineeringInit = knowledgeTask(repo, 'init engineering', env);
  const systemInit = knowledgeTask(repo, 'init system', env);
  index(engineering);
  index(system);
  index(join(repo, 'docs/memory'));
  for (const task of [engineeringInit, knowledgeTask(repo, 'update engineering', env)]) {
    assert.match(task, /Engineering authoring guide/);
    assert.match(task, /frameworks\//);
    assert.match(task, /examples\/engineering\/INDEX.md/);
    assert.doesNotMatch(task, /System knowledge authoring guide|examples\/system-knowledge\//);
  }
  for (const task of [systemInit, knowledgeTask(repo, 'update system --prune', env)]) {
    assert.match(task, /System knowledge authoring guide/);
    assert.match(task, /integrations\//);
    assert.match(task, /examples\/system-knowledge\/INDEX.md/);
    assert.doesNotMatch(task, /Engineering authoring guide|examples\/engineering\//);
  }
  for (const task of [engineeringInit, systemInit]) {
    assert.match(task, /Only INDEX.md is required/);
    assert.match(task, /empty directories/);
    assert.match(task, /never copy/i);
  }
  for (const task of [knowledgeTask(repo, 'update project', env), guidance(repo, engineering, system)!]) {
    assert.doesNotMatch(task, /authoring guide|examples\//);
  }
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
    const request = 'Check renamed smoke tests, not --prune examples.';
    const scoped = knowledgeTask(repo, `update ${scope} ${request}`, env);
    assert.ok(scoped.includes(request));
    assert.match(scoped, /Do not prune/);
    const task = knowledgeTask(repo, `update ${scope} --prune ${request}`, env);
    assert.ok(task.includes(request));
    assert.match(knowledgeTask(repo, `update ${scope} --prune`, env), /Prune only/);
    assert.match(task, /directly disproved/);
    assert.match(task, /Do not delete files/);
    assert.match(task, /Preserve decisions, incidents/);
    assert.match(task, /Missing sources or age alone prove nothing/);
    assert.doesNotMatch(task, /PRIVATE/);
  }
});

test('a shared knowledge checkout is the destination, not evidence for its own claims', t => {
  const { engineering, system, env } = fixture(t);
  for (const [scope, dir] of [['engineering', engineering], ['system', system]]) {
    mkdirSync(join(dir, '.git'), { recursive: true });
    const init = knowledgeTask(dir, `init ${scope} Inspect services under ../backend`, env);
    assert.match(init, /destination only/);
    assert.match(init, /Inspect services under ..\/backend/);
    assert.ok(!init.includes(`Start from ${JSON.stringify(dir)}`));
    index(dir);
    const subdir = join(dir, 'notes');
    mkdirSync(subdir);
    const update = knowledgeTask(subdir, `update ${scope} --prune`, env);
    assert.match(update, /destination only/);
    assert.match(update, /Ask.*source/);
    assert.match(update, /Prune only/);
    assert.ok(update.includes(JSON.stringify(dir)));
    assert.throws(() => knowledgeTask(dir, `init ${scope}`, env), /Already initialized/);
    assert.throws(() => knowledgeTask(dir, `update ${scope}`, { ...env, PI_ENGINEERING_DIR: dir, PI_SYSTEM_DIR: dir }), /separate/);
  }
});

test('reject malformed commands, linked paths and overlapping layers', t => {
  const { base, repo, system, engineering, env } = fixture(t);
  for (const args of ['', 'init', 'init project', 'init system --prune', 'update all', 'update system --force', 'update system --pruned', 'update system --prune --prune']) {
    assert.throws(() => knowledgeTask(repo, args, env), args);
  }
  assert.throws(() => knowledgeTask(base, 'init system', env), /Git checkout/);
  for (const path of ['../system', '/', base, join(repo, 'notes'), engineering, join(base, 'bad\npath')]) {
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
