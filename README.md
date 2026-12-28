# pi-context (local pilot)

Pi 1.12.0 extension for navigating reviewed guidance and maintaining checkout-specific notes. No runtime dependencies besides Pi, no daemon, custom tools, network calls or extra turns. The agent still chooses whether to read, edit or verify things. This is not enforcement or a replacement for tests, permissions or review.

## Try for one session

Inside a **trusted** Git checkout, run:

```sh
PI_ENGINEERING_DIR="$HOME/workspace/engineering" pi -ne -ns -e "$HOME/workspace/pi-context/index.js"
```

This disables auto-discovered extensions and skills for that session only. Pi still loads native context files such as `AGENTS.md`; check for instructions that assume disabled tools. Omit `-ne -ns` if intentionally testing alongside your usual setup. The pilot engineering index is a draft, not a replacement for reviewed team policy. Use a reviewed local checkout of your own standards when adopting this pattern. Use its real absolute directory, not a symlink. There is no auto-pull or revision pin.

- **Shared standards only:** set `PI_ENGINEERING_DIR` to a directory containing `INDEX.md`. Missing configured standards trigger guidance to disclose the gap.
- **Project memory:** add `docs/memory/INDEX.md` in a participating checkout. A heading and links to existing knowledge suffice. The file is the opt-in; do not scaffold empty topic pages. You can omit the environment variable for memory alone.
- With either source active, the agent also sees pointers to `GLOSSARY.md` and `docs/adr/` when present. Use accepted decisions for policy and approved exceptions, not notes. Without either source, outside Git, or without project trust, no guidance is added.

The hook checks the nearest `.git` marker (including a linked worktree) before each task. Paths and instructions, not the contents of notes, enter Pi's structured system prompt. Files read by the agent can reach the selected model. Keep sensitive details out. Use normal review for any note changes; the extension itself never writes or commits files. No automatic summarization on shutdown.

## Example index

```md
# Project knowledge

- Retry semantics, historical trigger, evidence: [inbox](inbox.md)
```

Prefer one short explanation per durable constraint. Link the test that shows the behavior. Separate externally reported causes from what the code can prove. Correct obsolete claims rather than appending competing versions. Skip routine activity. When project writes are out of scope, report discrepancies instead of editing notes.

## Check

`node --test` runs offline unit tests. The companion pilot in `../benchmarks/pi-context-20261228/` exercises the installed Pi SDK and actual serialized model requests. No global Pi configuration is needed.
