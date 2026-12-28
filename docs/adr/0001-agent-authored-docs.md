# Let the working agent author project documentation

**Status: Observed**

[The extension](../../index.ts) gives the agent documentation paths and evidence requirements instead of writing files from templates. The agent can use the code and tests it inspects to decide what is worth recording. This makes the quality and completeness of the resulting documents dependent on the agent; [the package check](../../scripts/check-package.ts) verifies guidance, not a model's compliance.
