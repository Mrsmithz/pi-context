# pi-context

A TypeScript extension that asks Pi to create and maintain project knowledge from the code it works on. Keep your glossary, architecture decisions and project notes in Git. No database, indexing service or manual setup files.

## Install

```sh
pi install npm:@mrsmithz/pi-context
```

Use the scoped name. The unscoped `pi-context` package on npm is unrelated. Tested with Pi 1.12.0.

To try it for one session without changing settings:

```sh
pi -e npm:@mrsmithz/pi-context
```

## How it works

Start Pi in a **trusted Git checkout** and ask it to make a change. You don't have to create any Markdown files first. Before each task, the extension checks which files exist in the nearest Git checkout and adds guidance to the system prompt. Pi uses its normal tools to inspect the project and write the docs alongside authorized changes.

| Path | What the agent should put there |
| --- | --- |
| [docs/memory/INDEX.md](docs/memory/INDEX.md) | Facts that matter for future work, with links to code, tests and supporting documents. |
| [GLOSSARY.md](GLOSSARY.md) | The project's own terms and what they mean. |
| [docs/adr/](docs/adr/) | Numbered architecture decision records. Start with a consequential choice the code demonstrates. Mark it **Observed** if there's no evidence of approval. |

For example, ask Pi to fix a duplicate delivery bug. It can link the regression test from the index, define what counts as a delivery, and document an existing deduplication boundary. It should not invent why a storage backend was chosen. If a relevant decision is already documented, Pi should reuse it rather than creating another record for the task.

Want docs before changing code? Ask Pi to **document this project from its source and tests**. Review the resulting diff like any other change.

## Optional shared standards

Use one `engineering/` directory across projects. Only `INDEX.md` has a required name. The [working example](examples/engineering/INDEX.md) uses relative links so you can copy the entire directory into a separate standards repository:

```text
engineering/
├── INDEX.md                # Which pages to read for a task
├── principles.md           # Rules that apply across projects
├── standards/
│   ├── architecture.md     # Where decisions and constraints belong
│   └── testing.md          # What evidence a change needs
├── languages/
│   ├── rust.md
│   └── typescript.md
└── practices/
    └── code-review.md      # How to review a change
```

To try the example from the root of a `pi-context` clone, run `PI_ENGINEERING_DIR="$(pwd -P)/examples/engineering" pi`. For regular use, review and adapt the pages, then set `PI_ENGINEERING_DIR` to the real absolute path of your own directory:

```sh
export PI_ENGINEERING_DIR="$HOME/workspace/engineering"
pi
```

During ordinary work Pi reads the index without updating it. If the configured index is missing, Pi is asked to report the gap. Project guidance works without this variable.

## Cross-repository knowledge

Use a separate `PI_SYSTEM_DIR` per product. For changes spanning repositories, the agent is prompted to consult its [index](examples/system-knowledge/INDEX.md), follow relevant business flows, and check the actual services, contracts and automated tests. Ordinary project work does not authorize edits to this shared memory or other repositories.

## `/knowledge` commands

Start Pi in a trusted source checkout or in the configured knowledge repository itself. For example, with sibling repositories in `~/workspace`:

```sh
export PI_ENGINEERING_DIR="$HOME/workspace/engineering"
export PI_SYSTEM_DIR="$HOME/workspace/system-knowledge"
cd "$HOME/workspace/order-service"
pi
```

Run one command at a time while Pi is idle. After the scope, describe what you want in plain language. From a source checkout, omit the request for a general pass over that checkout.

```text
/knowledge init engineering Document our TypeScript conventions and how CI enforces them.
/knowledge init system Trace checkout retries through payment-service and map the tests in robot-automation.
```

Each valid command starts an agent turn. The extension passes your request as text, not a list of paths. Name other trusted sources directly in your request.

**From a knowledge repository:** start Pi in `$PI_ENGINEERING_DIR` or `$PI_SYSTEM_DIR` (or a subdirectory). The configured directory must equal the Git checkout root for that scope. For example, from the engineering repository:

```text
/knowledge init engineering Derive testing conventions from the Rust services under ../backend.
/knowledge update engineering --prune Check our API standards against ../order-service and ../payment-service.
```

Here the checkout is the destination, not evidence for its own claims. Pi is asked to use the sources you identify and ask for clarification if they're missing or ambiguous. The same applies to `init system` and `update system` in the system knowledge repository. Shared targets cannot contain the current checkout or be nested under it.

`init` asks Pi to create the directory and `INDEX.md` from evidence, not a template. The parent directory must exist. Use separate real paths outside the source checkouts, without symlinks. If the index already exists, use `update` instead. Engineering patterns are observations for review, not approved team policy. System notes connect flows to source and test paths rather than duplicating schemas.

```text
/knowledge update project
/knowledge update project Explain how we now prevent duplicate orders.
/knowledge update engineering Recheck our CI rules after migrating to Vitest.
/knowledge update system Refresh the checkout flow using payment-service and robot-automation.
/knowledge update system --prune Retire obsolete checkout suite links after verifying their replacements in robot-automation.
```

`update` starts from an existing index. `project` targets only `docs/memory/` in the current checkout. Name any additional sources on each run. By default Pi corrects changed facts and lists proposed removals. Add `--prune` immediately after any update scope to ask Pi to remove individual obsolete claims or links with direct evidence from their owner and explain each removal.

For example, a verified suite rename can retire the old path. An unavailable test repository is **not** proof a suite was deleted. Pi is instructed to preserve uncertain claims, approved standards, decisions, incident history and whole files. Review the diff: these are agent instructions, not filesystem restrictions. The extension does not commit the result.

### How Pi chooses a structure

Shared `init` and `update` commands load just the relevant authoring guide:

| Scope | Guide | Optional example |
| --- | --- | --- |
| `engineering` | [Conventions, checks and exceptions](guidance/engineering.md) | [Engineering layout](examples/engineering/INDEX.md) |
| `system` | [Business flows, contracts and test coverage](guidance/system-knowledge.md) | [System layout](examples/system-knowledge/INDEX.md) |

Only `INDEX.md` is required. A Rust project can start with one short index and add `languages/rust.md` when it has enough material. Pi should keep an existing layout, link rather than duplicate facts, and never copy example content into your knowledge. Ordinary work and `/knowledge update project` do not load these guides.

## Boundaries

- Guidance is active in trusted Git checkouts, including worktrees and subdirectories. Nested repositories get their own paths. The extension skips symlinks and conflicting file types. It does not replace `AGENTS.md`.
- Pi is instructed not to write docs during questions, reviews or tasks with narrower scope. It should skip claims that lack evidence, not create placeholders. This is model guidance, not a permission system or a guarantee. Check the diff and verify the facts.
- The extension supplies paths and instructions, including the relevant bundled guide for shared commands. It does not preload your documents or the example contents. It does not write files itself, save transcripts, make network requests or schedule background turns. Normal agent reads and writes can incur model usage. Paths and files Pi reads can reach the selected model. Keep secrets out of notes.

Remove with `pi remove npm:@mrsmithz/pi-context`. Existing Markdown files stay in the project.

## Development

Use Node 24 and the pinned pnpm version via Corepack. Pi loads `index.ts` directly. No build step is required.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm check
corepack pnpm test
```

[CI](.github/workflows/test.yml) packs the npm artifact and checks its manifest and prompt behavior with the Pi SDK on Linux. To test macOS, run the workflow manually with `xcode-27`. These checks do not call a model or measure its compliance.
