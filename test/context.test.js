import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import context, { guidance } from '../index.js';

function fixture(t) {
  const base = mkdtempSync(join(realpathSync(tmpdir()), 'pi-context-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const repo = join(base, 'work');
  const standards = join(base, 'shared rules');
  mkdirSync(join(repo, '.git'), { recursive: true });
  mkdirSync(standards);
  writeFileSync(join(standards, 'INDEX.md'), 'DO NOT PRELOAD');
  return { base, repo, standards };
}

function optIn(repo) {
  mkdirSync(join(repo, 'docs/memory'), { recursive: true });
  writeFileSync(join(repo, 'docs/memory/INDEX.md'), 'DO NOT PRELOAD');
}

test('no global discovery and no work in an unconfigured project', t => {
  const { base, repo, standards } = fixture(t);
  assert.equal(guidance(base, standards), undefined);
  assert.equal(guidance(repo), undefined);
  assert.doesNotMatch(guidance(repo, standards), /DO NOT PRELOAD|memory|adr|GLOSSARY/);
});

test('trusted, opted-in checkout only; no inherited memory from parent Git roots', t => {
  const { repo } = fixture(t);
  optIn(repo);
  const child = join(repo, 'src');
  mkdirSync(child);
  mkdirSync(join(repo, 'docs/adr'));
  writeFileSync(join(repo, 'GLOSSARY.md'), 'DO NOT PRELOAD');
  const text = guidance(child);
  assert.match(text, /\.\.\/docs\/memory\/INDEX.md/);
  assert.match(text, /\.\.\/docs\/adr/);
  assert.match(text, /\.\.\/GLOSSARY.md/);
  assert.doesNotMatch(text, /DO NOT PRELOAD/);
  writeFileSync(join(child, '.git'), 'gitdir: /elsewhere');
  assert.equal(guidance(child), undefined);
  optIn(child);
  assert.match(guidance(child), /consult docs\/memory\/INDEX.md/);
});

test('paths from a symlinked subdirectory resolve inside the checkout', t => {
  const { base, repo } = fixture(t);
  optIn(repo);
  const src = join(repo, 'lib');
  const alias = join(base, 'alias');
  mkdirSync(src);
  symlinkSync(src, alias);
  assert.equal(guidance(alias), guidance(src));
});

test('ignores project symlink escapes and reports missing or invalid settings', t => {
  const { repo, standards } = fixture(t);
  symlinkSync(standards, join(repo, 'docs'));
  optIn(standards);
  symlinkSync(join(standards, 'docs/memory'), join(standards, 'memory'));
  assert.equal(guidance(repo), undefined);
  assert.match(guidance(repo, join(standards, 'missing')), /unavailable/);
  assert.throws(() => guidance(repo, '../engineering'), /absolute/);
  assert.throws(() => guidance(repo, '/tmp/\nnext'), /control/);
});

test('an invalid shared directory or a file named docs does not break other guidance', t => {
  const { repo, standards } = fixture(t);
  writeFileSync(join(repo, 'docs'), 'not a directory');
  assert.match(guidance(repo, standards), /read shared standards/);
  rmSync(join(repo, 'docs'));
  optIn(repo);
  const text = guidance(repo, join(standards, 'INDEX.md'));
  assert.match(text, /unavailable/);
  assert.match(text, /docs\/memory\/INDEX.md/);
});

test('a symlinked ADR directory is not offered as a source of project policy', t => {
  const { repo, standards } = fixture(t);
  optIn(repo);
  symlinkSync(standards, join(repo, 'docs/adr'));
  assert.doesNotMatch(guidance(repo), /docs\/adr/);
});

test('Pi hook respects trust, preserves other prompt sections and sees checkout changes', t => {
  const { repo } = fixture(t);
  const saved = process.env.PI_ENGINEERING_DIR;
  delete process.env.PI_ENGINEERING_DIR;
  t.after(() => {
    if (saved !== undefined) process.env.PI_ENGINEERING_DIR = saved;
  });
  let before;
  context({ on(event, hook) { assert.equal(event, 'before_agent_start'); before = hook; } });
  const prompt = trusted => {
    const sections = { other: 'preserved' };
    before({ systemPromptOptions: { sections } }, { cwd: repo, isProjectTrusted: () => trusted });
    assert.equal(sections.other, 'preserved');
    return sections.git_engineering;
  };
  assert.equal(prompt(true), undefined);
  optIn(repo);
  assert.equal(prompt(false), undefined);
  const text = prompt(true);
  assert.match(text, /historical evidence/);
  assert.match(text, /contradictory/);
  assert.match(text, /reported causes/);
  rmSync(join(repo, 'docs/memory/INDEX.md'));
  assert.equal(prompt(true), undefined);
});
