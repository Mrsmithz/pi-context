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

Use that index to link to team standards. The extension asks Pi to read it without modifying it. It never clones or updates a standards checkout. If the configured index is missing, Pi is asked to report the gap. Project guidance works without this variable.

## Boundaries

- Guidance is active in trusted Git checkouts, including worktrees and subdirectories. Nested repositories get their own paths. The extension skips symlinks and conflicting file types. It does not replace `AGENTS.md`.
- Pi is instructed not to write docs during questions, reviews or tasks with narrower scope. It should skip claims that lack evidence, not create placeholders. This is model guidance, not a permission system or a guarantee. Check the diff and verify the facts.
- The extension supplies paths and instructions, not document bodies. It does not write files itself, save transcripts, make network requests or schedule extra turns. Normal agent reads and writes can incur model usage. Paths and files Pi reads can reach the selected model. Keep secrets out of notes.

Remove with `pi remove npm:@mrsmithz/pi-context`. Existing Markdown files stay in the project.

## Development

Use Node 24 and the pinned pnpm version via Corepack. Pi loads `index.ts` directly. No build step is required.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm check
corepack pnpm test
```

[CI](.github/workflows/test.yml) packs the npm artifact and checks its manifest and prompt behavior with the Pi SDK on Linux. To test macOS, run the workflow manually with `xcode-27`. These checks do not call a model or measure its compliance.
