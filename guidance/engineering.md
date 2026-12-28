## Engineering authoring guide

Help someone decide how to make and verify a change. Keep reusable decisions, conventions and recurring pitfalls with verified remedies. Leave service internals in the owning repository.

Use `INDEX.md` to route tasks to relevant pages. Possible destinations:

- `principles.md` — durable trade-offs across projects.
- `standards/` — architecture, testing or security requirements and how to check them.
- `languages/` — language idioms and toolchain conventions, such as Rust or TypeScript.
- `frameworks/` — framework-specific patterns, such as Axum, Robot Framework or Playwright.
- `practices/` — repeatable work such as code review or error handling.

Label inferred patterns **Observed**. Cite representative sources, state where each practice applies and note exceptions. A common pattern is not an approved standard. If a CI rule and observed code disagree, report the conflict rather than silently changing policy.

On update, check affected guidance against current configuration, checks and reviewed decisions. Keep historical rationale and link superseded guidance to its replacement when known.
