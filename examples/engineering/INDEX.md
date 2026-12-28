# Shared engineering guidance

Start with [principles](principles.md). Then follow only the links relevant to the task. Resolve relative links from this directory, not the project being edited.

| Task | Read |
| --- | --- |
| Change a public contract or move responsibility between components | [Architecture](standards/architecture.md) |
| Fix a bug or change behavior | [Testing](standards/testing.md) |
| Work in a specific language | [Rust](languages/rust.md) or [TypeScript](languages/typescript.md) |
| Review a change | [Code review](practices/code-review.md) |

For example, a TypeScript retry bug calls for principles, testing and TypeScript. Consult architecture too if the fix changes which component owns retries.
