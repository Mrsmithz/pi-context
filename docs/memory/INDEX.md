# Project knowledge

- **Activation:** [the prompt hook](../../index.ts) checks Pi project trust before discovery. The nearest `.git` file or directory sets the boundary, not the presence of an index. [Discovery tests](../../test/context.test.ts) cover nested repositories, missing paths and symlinks.
- **Documentation:** use the [glossary](../../GLOSSARY.md) and [agent-authored documentation decision](../adr/0001-agent-authored-docs.md) to distinguish guidance from enforcement. Missing and blocked paths must not be treated alike: writing through a linked parent could affect another checkout.
- **Packaging:** [the manifest](../../package.json) ships TypeScript directly. [The SDK check](../../scripts/check-package.ts) loads the packed directory and exercises trusted and untrusted prompts without provider calls. It does not test whether a model follows the guidance.
