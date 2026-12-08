# Highlights are capped so every syntax colour passes on them

- **Status:** accepted
- **Date:** 2026-12-08

## Context

The contrast gate checked only the editor text colour on highlight backgrounds:
selection, word and search highlights, diff, merge and debug lines. Code keeps
its syntax colours on most of those highlights, and 58 of the 828 syntax pairs
on them were below 4.5:1 in the VS Code themes (tracker: M3L-223). The JetBrains
and Zed ports, which copy the same colours, failed the same way. The worst was a
dark keyword on a JetBrains search match at 2.21:1.

Two syntax colours set the limit. The light comment colour is 5.44:1 on the
light editor, and the dark keyword colour is 6.29:1 on the dark one. Any tint
that keeps them at 4.5:1 can differ from the editor background by about 1.2:1
in the light theme and 1.4:1 in the dark one.

## Options

- **Cap every highlight so every pair passes.** Highlights get fainter, most of
  all the light selection, but no text pair is exempt and the gate stays simple.
- **Pass everything but the selection, and record it as an exception.** The
  selection keeps its strength, and selected code below 4.5:1 is accepted.
- **Darken the comment colour in m3l-design.** Highlights could stay stronger,
  but the fix moves to another repository and waits for its release.

## Decision

Cap every highlight. Each highlight alpha that code sits under is the smaller
of its decision 0005 value and the strongest step of 0.01 at which all nine
syntax roles reach 4.5:1, worked out per theme. An alpha can therefore differ
between the light and the dark theme.

The rules behind the gate pairs:

| Target    | Pairs checked                                                                                                                  | Why                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| VS Code   | Every role on every highlight `TEXT_PAIRS` checks the editor text on, and the caret-line highlights over the current-line tint | The caret line sits under word, bracket, tab stop and debug highlights                                    |
| VS Code   | No role on a find match                                                                                                        | VS Code repaints a find match with `editor.findMatchForeground` and `editor.findMatchHighlightForeground` |
| JetBrains | Every role on each highlight that keeps syntax colours                                                                         | Scheme colours are opaque, so a highlight replaces the caret row instead of stacking on it                |
| JetBrains | Search results set the VS Code find-match foregrounds                                                                          | The same repaint as VS Code, so the stronger match tint can stay                                          |
| Zed       | Every role on every code highlight, on its own and over the active line, and on every player's selection                       | Zed has no search-match text colour, so its two search tints are capped too                               |

Both editors hide the current-line tint while a selection is not empty, so a
selection is checked on the plain editor only.

## Consequences

- `pnpm check:contrast` checks 1,008 syntax pairs in the VS Code themes, as the
  `vscode-syntax` set, and more pairs in JetBrains and Zed. A darker highlight
  or a lighter syntax colour fails it.
- The light selection is about 1.2:1 against the editor, down from 1.67:1, and
  the current-line tint drops from 0.08 to 0.05 so the selection stays the
  stronger of the two. Their hue still tells them apart.
- In Zed, the current search match differs from the other matches by its
  stronger tint only, which is weaker than before.
- Revisit when m3l-design ships darker tertiary text or highlight roles: the
  cap then rises, and decision 0005's own alphas may come back.
