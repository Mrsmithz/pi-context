import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = mkdtempSync(join(realpathSync(tmpdir()), 'pi-context-package-'));
const agentDir = join(root, 'agent');
const cwd = join(root, 'project/src');
const shared = join(root, 'shared');
const packageDir = resolve(process.argv[2]);
process.env.PI_SYSTEM_DIR = join(root, 'system');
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
      const errors: unknown[] = [];
      await session.bindExtensions({ onError: e => errors.push(e) });
      const calls: string[] = [];
      session.agent.prompt = async messages => { calls.push(JSON.stringify(messages)); };
      assert.ok(session.extensionRunner.getCommand('knowledge'));
      await session.prompt('/knowledge init system Trace checkout retries across services.');
      await session.waitForIdle();
      assert.deepEqual(errors, []);
      assert.equal(calls.length, projectTrusted ? 1 : 0);
      if (projectTrusted) {
        assert.match(calls[0], /Knowledge init: system/);
        assert.match(calls[0], /Trace checkout retries across services\./);
        assert.match(calls[0], /System knowledge authoring guide/);
        assert.doesNotMatch(calls[0], /Engineering authoring guide/);
        assert.doesNotMatch(calls[0], /PRIVATE|"git_engineering"|Create \.\.\/GLOSSARY\.md/);
        await session.prompt('/knowledge update system --prune');
        await session.waitForIdle();
        assert.equal(calls.length, 1);
        await session.prompt('/knowledge update engineering --prune Recheck the Jest migration.');
        await session.waitForIdle();
        assert.equal(calls.length, 2);
        assert.match(calls[1], /Prune only/);
        assert.match(calls[1], /Recheck the Jest migration\./);
        assert.match(calls[1], /Engineering authoring guide/);
        assert.doesNotMatch(calls[1], /System knowledge authoring guide/);
        for (const [call, scope] of [[calls[0], 'system-knowledge'], [calls[1], 'engineering']]) {
          const example = join(realpathSync(packageDir), 'examples', scope, 'INDEX.md');
          assert.ok(existsSync(example) && call.includes(example));
        }
        process.env.PI_ENGINEERING_DIR = join(root, 'project');
        await session.prompt('/knowledge init engineering Compare services under ../backend.');
        await session.waitForIdle();
        assert.equal(calls.length, 3);
        assert.match(calls[2], /destination only/);
        assert.match(calls[2], /Compare services under/);
        process.env.PI_ENGINEERING_DIR = shared;
        await session.prompt('/knowledge update project');
        await session.waitForIdle();
        assert.equal(calls.length, 4);
        assert.doesNotMatch(calls[3], /authoring guide|examples\/(engineering|system-knowledge)\//);
      }
      const prompt = async () => {
        const result = await session.extensionRunner.emitBeforeAgentStart(
          { messageType: 'user', prompt: 'Investigate' },
          { cwd, sections: { other: 'preserved' } },
        );
        assert.deepEqual(errors, []);
        const sections = result.systemPromptOptions.sections;
        assert.equal(sections?.other, 'preserved');
        return sections.git_engineering;
      };
      if (!projectTrusted) {
        assert.equal(await prompt(), undefined);
        continue;
      }
      const text = await prompt();
      assert.ok(text);
      assert.match(text, /\.\.\/docs\/memory\/INDEX.md/);
      assert(text.includes(join(shared, 'INDEX.md')));
      assert.doesNotMatch(text, /PRIVATE|authoring guide|examples\//);
      rmSync(projectIndex);
      const refreshed = await prompt();
      assert.ok(refreshed);
      assert.match(refreshed, /Create \.\.\/docs\/memory\/INDEX.md/);
      delete process.env.PI_ENGINEERING_DIR;
      const bootstrap = await prompt();
      assert.ok(bootstrap);
      assert.doesNotMatch(bootstrap, /shared standards/);
      assert.match(bootstrap, /Create \.\.\/GLOSSARY.md/);
      assert.match(bootstrap, /Create \.\.\/docs\/adr/);
      assert.equal(existsSync(projectIndex), false);
      writeFileSync(projectIndex, 'PRIVATE PROJECT BODY');
      writeFileSync(join(root, 'project/GLOSSARY.md'), 'PRIVATE GLOSSARY');
      mkdirSync(join(root, 'project/docs/adr'));
      const maintained = await prompt();
      assert.ok(maintained);
      assert.match(maintained, /Consult \.\.\/docs\/memory\/INDEX.md/);
      assert.doesNotMatch(maintained, /PRIVATE|Create \.\.\//);
    } finally {
      session.dispose();
    }
  }
  console.log('Packed Pi extension: trust, knowledge commands, discovery, prompt and refresh checks passed.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
