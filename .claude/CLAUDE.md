# CLAUDE.md

m3l-themes generates editor, terminal and code-block themes from the m3l-design tokens.

- Theme files are generated. Change the generator, never a generated file.
- `design/` is a vendored copy of m3l-design. Replace it with `sync-design.sh` from the m3l-design checkout, never edit it.

Read @docs/design.md before changing behaviour. Decisions are in `docs/decisions/`.

## Commands

<!-- The groundwork bootstrap fills this section with the commands that check a change.
Until then there are none, and `verify` fails on purpose. -->

## Conventions

- Commit with `git commit -s`, signed, as a Conventional Commit. The `main` ruleset rejects
  anything else.
- Work in a worktree off a freshly fetched `origin/main`, never in the main checkout. A hook
  blocks edits and commits there.
- Markdown follows m3l-design: bold, never italics, GitHub alerts matched to severity,
  plain sentences, tables for tabular data.

## Gotchas

<!-- Add a line here each time Claude gets something wrong twice: what it did, what is true. -->
