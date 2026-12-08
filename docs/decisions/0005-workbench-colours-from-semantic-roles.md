# Workbench colours come from m3l-design semantic roles

- **Status:** proposed
- **Date:** 2026-12-08
- **Deciders:** enri3l, giulmonte (tracker: M3L-217)

## Context

The VS Code theme must set every documented workbench colour key, not a core
set (tracker: M3L-8). The VS Code theme colour reference lists 971 keys. The
copy this project checks against is `vscode/color-keys.json`, taken from the
reference's source file at a pinned commit, with the commit and the date the
page was approved.

The vendored m3l-design (`v1.6.1`) has no workbench role group. It has
surfaces, text, borders, the accent, four status colours and a few component
tokens (buttons, inputs, badges, links). Some VS Code keys must be translucent,
because VS Code paints them over text: selections, find matches, diff lines.
No m3l-design token has those alphas.

Every text colour must reach 4.5:1 on every background it sits on, as
`design/source/foundations/contrast.md` requires.

## Options

- **Set a core set and leave the rest to VS Code's defaults.** Small and quick.
  The defaults are derived from VS Code's own colours, so unset keys show blue
  and grey that are not monte3l colours. Ruled out by the M3L-8 decision.
- **Map every key onto an existing m3l-design token, with an alpha where VS
  Code needs translucency.** Every colour stays a design-system colour, and a
  re-sync moves the whole theme. It costs a large table, and a few alphas that
  are chosen here, not upstream.
- **Pick workbench colours inside m3l-themes.** Full freedom, but the colours
  would sit outside the design system and drift from it on every re-sync.

## Decision

Map every key onto an existing token. It keeps the theme inside the design
system, like the syntax colours (decision 0001) and the ANSI palette (decision
0004).

The table is `src/vscode/workbench-colors.ts`, one entry per key, grouped as
the reference groups them. An entry names a token, a token per theme, or, for
the ANSI cyan and the dark bright colours only, the OKLab midpoint of two
tokens (decision 0004). An entry can carry an alpha, which multiplies the
token's own alpha.

The rules, applied the same way in both themes:

| Area                                                                                                    | Source                                                                                       |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Editor, tabs in focus, terminal, welcome page                                                           | `color-surface-default`                                                                      |
| Side bar, panel, inactive tabs, section headers                                                         | `color-surface-subtle`                                                                       |
| Activity bar, status bar, title bar                                                                     | `color-surface-sunken`                                                                       |
| Widgets: hover, suggest, menus, quick input, notifications                                              | `color-surface-raised`, edged with `color-border-default`, shadow `color-overlay-scrim`      |
| Hover rows, selected rows                                                                               | `color-surface-hover`, `color-surface-selected`                                              |
| Body text, secondary text, hints and line numbers                                                       | `color-text-primary`, `color-text-secondary`, `color-text-tertiary`                          |
| Accent: focus, active tab edge, badges, matches in lists                                                | `color-accent-*`, `color-focus-ring`, `color-text-on-accent`                                 |
| Buttons, inputs, dropdowns, badges, links                                                               | The component tokens of the same name                                                        |
| Errors, warnings, info, success, diff, git, testing                                                     | `color-status-*`: `text` for text, `border` for icons and markers, `surface` for backgrounds |
| Symbol icons, bracket colours, debug values                                                             | The decision 0001 syntax roles                                                               |
| Terminal ANSI colours                                                                                   | Decision 0004, slot for slot                                                                 |
| High-contrast-only keys (`contrastBorder`, `contrastActiveBorder`) and borders the design does not draw | Fully transparent                                                                            |

The alphas, all on the accent, a status border or `color-text-tertiary`.
[Decision 0007](0007-highlights-capped-for-syntax-colours.md) caps each
highlight that code sits under, per theme, so the syntax colours pass on it:
those values in `src/vscode/workbench-colors.ts` are lower than this table.

| Use                                                  |            Alpha |
| ---------------------------------------------------- | ---------------: |
| Selection                                            |             0.28 |
| Inactive selection                                   |             0.16 |
| Find, word, symbol and diff text highlights          |             0.20 |
| Weak highlights: selection and word occurrences      |             0.12 |
| Whole-line tints: current line, diff and merge lines |     0.05 to 0.10 |
| Scroll bar slider, rest, hover, active               | 0.30, 0.45, 0.60 |

### Contrast

`TEXT_PAIRS` in the same file lists every text colour with the backgrounds it
sits on, as a stack from the bottom layer up, so a translucent highlight is
checked composited over the surface under it. There are 426 pairs, 820 checks
across both themes. `pnpm check:contrast` checks them in the generated theme
files and fails below 4.5:1.

Text that WCAG exempts is not in the pairs: disabled text, and icons and
markers, which are not text. The terminal pairs follow decision 0004: the three
background-side slots are checked under the foreground instead.

Two choices were forced by the gate. A filter match in a list has no background
fill, only its border, because the accent text on a warning tint drops to
4.0:1 on a dark widget. The base-branch label in the source control graph uses
the warning text colour, not the warning border, because on-accent text on the
light warning border is 3.66:1.

## Consequences

- No documented key is left to VS Code's defaults. A test fails if the table
  and `vscode/color-keys.json` disagree in either direction.
- A change to a surface, text, accent or status token moves the whole
  workbench. Read each m3l-design release's changelog before a re-sync, and
  expect `pnpm check:contrast` to catch a pair that drops.
- The alphas are chosen here. When m3l-design ships workbench or highlight
  roles, use them and supersede this record.
- The key list grows with VS Code. To refresh it, copy the keys from the
  reference's source at a new commit into `vscode/color-keys.json`, update the
  commit and date, then map every new key. The test names each one that is
  missing.
