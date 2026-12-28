# pi-context

Give Pi a starting point for shared engineering standards and project knowledge. Keep the knowledge in Markdown, review changes in Git, and let the agent read only the notes relevant to the task.

## Install

Tested with Pi 1.12.0. Install the scoped package, not the unrelated `pi-context` package on npm:

```sh
pi install npm:@mrsmithz/pi-context
```

Or try it for one session without adding it to Pi settings:

```sh
pi -e npm:@mrsmithz/pi-context
```

Use a trusted Git checkout and configure one or both sources below. With neither configured the extension adds nothing to the prompt. Pi's normal `AGENTS.md` discovery is unchanged.

## Project notes

Create `docs/memory/INDEX.md` at the repository root. Start with one useful fact or link to an existing document. For example:

```md
# Project knowledge

- Changing retry behavior? Read the [delivery contract](../delivery.md)
  and run the [duplicate delivery tests](../../test/delivery.test.js).
```

Use paths that exist in your repository. Ask Pi to investigate a relevant task. It gets a pointer to the index, not a copy of every document. When changing code, Pi is encouraged to correct conflicting notes, link evidence and preserve the reason for a change when the code alone can't explain it. Check the diff before committing. Historical notes are not permission to act.

## Shared standards

Set `PI_ENGINEERING_DIR` to the real absolute path of a trusted local directory containing `INDEX.md`:

```sh
export PI_ENGINEERING_DIR="$HOME/workspace/engineering"
pi
```

Use this index to link to applicable standards, for example testing, error handling or language conventions. The extension never clones or updates that checkout. If the configured index is missing, Pi is asked to disclose the gap. Unset the variable to use project notes alone.

## Behavior and limits

- Before each task in a trusted checkout, the extension finds the nearest `.git` directory or worktree marker. Paths work from subdirectories. Nested repositories do not inherit the outer project's notes.
- When a source is configured, the extension also points to `GLOSSARY.md` and `docs/adr/` if present. Use real files and directories, not symlinks.
- The extension adds instructions and paths to Pi's system prompt. It makes no network requests, writes no files and starts no extra model turns. Paths and any documents the agent reads can reach the selected model. Keep private data out of notes.
- This is guidance, not enforcement. Pi can miss a relevant document. Use tests, review and explicit approval for consequential decisions. No database, background indexing or transcript storage is required.

To remove the extension, run `pi remove npm:@mrsmithz/pi-context`. This leaves your Markdown files intact.

## Development

Run `node --test` for offline unit tests. CI also packs the npm tarball and exercises its manifest and prompt hook with the Pi SDK, without provider credentials.
