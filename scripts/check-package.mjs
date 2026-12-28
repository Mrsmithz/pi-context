import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = mkdtempSync(join(realpathSync(tmpdir()), 'pi-context-package-'));
const agentDir = join(root, 'agent');
const cwd = join(root, 'project/src');
const shared = join(root, 'shared');
const packageDir = resolve(process.argv[2]);
Object.assign(process.env, { HOME: root, PI_CODING_AGENT_DIR: agentDir, PI_ENGINEERING_DIR: shared, PI_OFFLINE: '1' });

try {
  const { createAgentSession, DefaultResourceLoader, SessionManager, SettingsManager } = await import('@earendil-works/pi-coding-agent');
  for (const dir of [agentDir, cwd, shared, join(root, 'project/.git'), join(root, 'project/docs/memory')]) {
    mkdirSync(dir, { recursive: true });
  }
  const projectIndex = join(root, 'project/docs/memory/INDEX.md');
  writeFileSync(projectIndex, 'PRIVATE PROJECT BODY');
  writeFileSync(join(shared, 'INDEX.md'), 'PRIVATE SHARED BODY');
  for (const projectTrusted of [false, true]) {
    const settingsManager = SettingsManager.inMemory({}, { projectTrusted });
    const resourceLoader = new DefaultResourceLoader({
      cwd, agentDir, settingsManager, noExtensions: true, noSkills: true, noPromptTemplates: true,
      noThemes: true, additionalExtensionPaths: [packageDir],
    });
    await resourceLoader.reload();
    assert.deepEqual(resourceLoader.getExtensions().errors, []);
    const { session } = await createAgentSession({
      cwd, agentDir, settingsManager, resourceLoader, sessionManager: SessionManager.inMemory(cwd),
    });
    try {
      const errors = [];
      await session.bindExtensions({ onError: e => errors.push(e) });
      const prompt = async () => {
        const result = await session.extensionRunner.emitBeforeAgentStart({ prompt: 'Investigate' }, { cwd });
        assert.deepEqual(errors, []);
        return result.systemPromptOptions.sections.git_engineering;
      };
      if (!projectTrusted) {
        assert.equal(await prompt(), undefined);
        continue;
      }
      const text = await prompt();
      assert.match(text, /\.\.\/docs\/memory\/INDEX.md/);
      assert(text.includes(join(shared, 'INDEX.md')));
      assert.doesNotMatch(text, /PRIVATE/);
      rmSync(projectIndex);
      assert.doesNotMatch(await prompt(), /docs\/memory/);
    } finally {
      session.dispose();
    }
  }
  console.log('Packed Pi extension: trust, discovery, prompt and refresh checks passed.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
