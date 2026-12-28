# Project knowledge

- **Activation:** [the prompt hook](../../index.ts) checks Pi project trust before discovery. The nearest `.git` file or directory sets the boundary, not the presence of an index. [Discovery tests](../../test/context.test.ts) cover nested repositories, missing paths and symlinks.
- **Documentation:** use the [glossary](../../GLOSSARY.md) and [agent-authored documentation decision](../adr/0001-agent-authored-docs.md) to distinguish guidance from enforcement. Missing and blocked paths must not be treated alike: writing through a linked parent could affect another checkout.
- **Shared knowledge:** [command tests](../../test/knowledge.test.ts) cover separate targets, explicit source checkouts and opt-in pruning. `/knowledge` starts a custom turn instead of mixing the command with ordinary project bootstrap and read-only shared guidance. The next ordinary turn resumes discovery.
- **Packaging:** [the manifest](../../package.json) ships TypeScript directly. [The SDK check](../../scripts/check-package.ts) loads the packed directory and exercises trusted and untrusted prompts without provider calls. It does not test whether a model follows the guidance.
