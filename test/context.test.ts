import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { guidance } from '../index.ts';

function active(cwd: string, standards?: string): string {
  const text = guidance(cwd, standards);
  assert.ok(text);
  return text;
}

function fixture(t: TestContext) {
  const base = mkdtempSync(join(realpathSync(tmpdir()), 'pi-context-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const repo = join(base, 'work');
  const standards = join(base, 'shared rules');
  mkdirSync(join(repo, '.git'), { recursive: true });
  mkdirSync(standards);
  writeFileSync(join(standards, 'INDEX.md'), 'DO NOT PRELOAD');
  return { base, repo, standards };
}

function optIn(repo: string) {
  mkdirSync(join(repo, 'docs/memory'), { recursive: true });
  writeFileSync(join(repo, 'docs/memory/INDEX.md'), 'DO NOT PRELOAD');
}

test('bootstrap is limited to Git and requires authorized edits and evidence', t => {
  const { base, repo, standards } = fixture(t);
  assert.equal(guidance(base, standards), undefined);
  const text = active(repo);
  assert.match(text, /Only during authorized edits/);
  assert.match(text, /No doc writes for questions, reviews, read-only/);
  assert.match(text, /Create docs\/memory\/INDEX.md/);
  assert.match(text, /Create GLOSSARY.md/);
  assert.match(text, /Create docs\/adr/);
  assert.match(text, /codebase, tests and existing docs/);
  assert.match(text, /Observed, never invent approval or rationale/);
  assert.doesNotMatch(active(repo, standards), /DO NOT PRELOAD/);
});

test('nested Git roots do not inherit project notes or decisions', t => {
  const { repo } = fixture(t);
  optIn(repo);
  const child = join(repo, 'src');
  mkdirSync(child);
  mkdirSync(join(repo, 'docs/adr'));
  writeFileSync(join(repo, 'GLOSSARY.md'), 'DO NOT PRELOAD');
  const text = active(child);
  assert.match(text, /\.\.\/docs\/memory\/INDEX.md/);
  assert.match(text, /\.\.\/docs\/adr/);
  assert.match(text, /\.\.\/GLOSSARY.md/);
  assert.doesNotMatch(text, /DO NOT PRELOAD/);
  writeFileSync(join(child, '.git'), 'gitdir: /elsewhere');
  assert.doesNotMatch(active(child), /\.\.\/|Consult docs/);
  optIn(child);
  assert.match(active(child), /Consult docs\/memory\/INDEX.md/);
});

test('paths from a symlinked subdirectory resolve inside the checkout', t => {
  const { base, repo } = fixture(t);
  optIn(repo);
  const src = join(repo, 'lib');
  const alias = join(base, 'alias');
  mkdirSync(src);
  symlinkSync(src, alias);
  assert.equal(active(alias), active(src));
});

test('ignores project symlink escapes and reports missing or invalid settings', t => {
  const { repo, standards } = fixture(t);
  symlinkSync(standards, join(repo, 'docs'));
  optIn(standards);
  symlinkSync(join(standards, 'docs/memory'), join(standards, 'memory'));
  assert.doesNotMatch(active(repo), /docs\//);
  assert.match(active(repo, join(standards, 'missing')), /unavailable/);
  assert.throws(() => guidance(repo, '../engineering'), /absolute/);
  assert.throws(() => guidance(repo, '/tmp/\nnext'), /control/);
});

test('an invalid shared directory or a file named docs does not break other guidance', t => {
  const { repo, standards } = fixture(t);
  writeFileSync(join(repo, 'docs'), 'not a directory');
  assert.match(active(repo, standards), /read shared standards/);
  rmSync(join(repo, 'docs'));
  optIn(repo);
  const text = active(repo, join(standards, 'INDEX.md'));
  assert.match(text, /unavailable/);
  assert.match(text, /docs\/memory\/INDEX.md/);
});

test('a symlinked ADR directory is not offered as a source of project policy', t => {
  const { repo, standards } = fixture(t);
  optIn(repo);
  symlinkSync(standards, join(repo, 'docs/adr'));
  assert.doesNotMatch(active(repo), /docs\/adr/);
});

test('project guidance asks to reconcile stale notes and distinguish reported causes', t => {
  const { repo } = fixture(t);
  optIn(repo);
  const text = active(repo);
  assert.match(text, /historical evidence/);
  assert.match(text, /contradictory/);
  assert.match(text, /reported causes/);
  rmSync(join(repo, 'docs/memory/INDEX.md'));
  assert.match(active(repo), /Create docs\/memory\/INDEX.md/);
});

test('do not propose creating through dangling links or over directories', t => {
  const { repo } = fixture(t);
  mkdirSync(join(repo, 'docs'));
  symlinkSync('missing', join(repo, 'docs/memory'));
  mkdirSync(join(repo, 'GLOSSARY.md'));
  const text = active(repo);
  assert.doesNotMatch(text, /INDEX.md|GLOSSARY.md/);
  assert.match(text, /Create docs\/adr/);
});
