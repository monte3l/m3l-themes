# Syntax colours come from existing m3l-design roles

- **Status:** accepted
- **Date:** 2026-12-08
- **Deciders:** enri3l, giulmonte (tracker: M3L-6)

## Context

The VS Code theme needs colours for TextMate scopes and semantic tokens. The
vendored m3l-design (`v1.6.1`) has no syntax role group: the CodeBlock docs
say syntax-highlighting tokens are out of v1 scope, and the brand book repeats
it. The m3l-design roadmap lists a syntax role group as something m3l-themes
needs, with no date and nobody assigned, and says that until then the theme
waits or maps colours itself.

Every text colour the theme uses must pass 4.5:1 against every surface it can
sit on, as `design/source/foundations/contrast.md` requires.

## Options

- **Wait for an upstream syntax role group.** The colours would be designed
  once, in m3l-design, for every consumer. It costs an open-ended wait: nothing
  is planned upstream, so the VS Code theme cannot start.
- **Map syntax roles onto existing m3l-design roles.** The theme can start now,
  and every colour already has a contrast check in both themes. It costs some
  meaning: strings borrow the success colour and constants borrow the warning
  colour, so a reader of the tokens has to know the mapping.
- **Pick new colours inside m3l-themes.** Full freedom, but the colours would
  sit outside the design system, with no contrast table upstream, and they
  would drift from it on every re-sync.

## Decision

Map syntax roles onto existing m3l-design roles. It is the only option that
unblocks the theme today without leaving the design system, and all but one of
its colours are semantic tokens whose contrast m3l-design already checks.

The generator resolves each role through the theme's light or dark mode, so the
mapping is written once, in semantic token names. Only `type` uses primitives,
because no semantic token carries a second accent step.

| Syntax role   | TextMate scopes (examples)                                                               | Semantic token types                                                         | m3l-design token                                 | Light       | Dark        |
| ------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------ | ----------- | ----------- |
| `foreground`  | `source`, `variable`, `meta.property-name`                                               | `variable`, `parameter`, `property`                                          | `color-text-primary`                             | neutral.950 | neutral.50  |
| `punctuation` | `punctuation`, `keyword.operator`                                                        | `operator`                                                                   | `color-text-secondary`                           | neutral.700 | neutral.300 |
| `comment`     | `comment`, `punctuation.definition.comment`                                              | `comment`                                                                    | `color-text-tertiary`                            | neutral.600 | neutral.400 |
| `keyword`     | `keyword`, `storage`, `storage.type`, `entity.name.tag`                                  | `keyword`, `modifier`                                                        | `color-accent-text`                              | wine.700    | wine.400    |
| `type`        | `entity.name.type`, `entity.name.class`, `support.type`, `support.class`                 | `type`, `class`, `interface`, `enum`, `struct`, `typeParameter`, `namespace` | `color.wine.600` / `color.wine.300` (primitives) | wine.600    | wine.300    |
| `function`    | `entity.name.function`, `support.function`, `entity.other.attribute-name`                | `function`, `method`, `decorator`                                            | `color-status-info-text`                         | blue.700    | blue.300    |
| `string`      | `string`, `string.regexp`, `markup.inline.raw`                                           | `string`, `regexp`                                                           | `color-status-success-text`                      | green.700   | green.300   |
| `constant`    | `constant.numeric`, `constant.language`, `constant.character.escape`, `support.constant` | `number`, `enumMember`, `macro`                                              | `color-status-warning-text`                      | amber.700   | amber.300   |
| `invalid`     | `invalid`, `invalid.deprecated`                                                          | none                                                                         | `color-status-danger-text`                       | red.700     | red.300     |

No role sets a font style. Comments stay upright, and emphasis comes only from
colour, which keeps the mono face at its most legible.

The table names example scopes. The generator owns the full scope list, and
every scope it adds maps to one of these nine roles, never to a new colour.

### Contrast

The lowest ratio of each role against every surface in `contrast.md` (default,
subtle, sunken, raised, hover, selected, code), computed with the method in
that file:

| Syntax role   | Light lowest (surface) | Dark lowest (surface) |
| ------------- | ---------------------: | --------------------: |
| `foreground`  |         14.56 (sunken) |         13.16 (hover) |
| `punctuation` |          6.65 (sunken) |          8.39 (hover) |
| `comment`     |          4.51 (sunken) |          5.71 (hover) |
| `keyword`     |          8.61 (sunken) |          4.66 (hover) |
| `type`        |          5.69 (sunken) |          6.53 (hover) |
| `function`    |          5.53 (sunken) |          7.65 (hover) |
| `string`      |          5.26 (sunken) |          7.93 (hover) |
| `constant`    |          5.69 (sunken) |          7.46 (hover) |
| `invalid`     |          5.91 (sunken) |          7.30 (hover) |

Every role passes 4.5:1 on every surface. `comment` in light on the sunken
surface (4.51) and `keyword` in dark on the hover surface (4.66) are the
tightest pairs, and they are the same pairs `contrast.md` already lists as the
tightest for those tokens.

## Consequences

- The VS Code theme (tracker: M3L-8) can start. The generator reads this table
  and must fail when any role drops below 4.5:1 on any surface after a
  re-sync, as `docs/design.md` requires.
- A change to a status or accent token in m3l-design changes the syntax
  colours too. The changelog of each m3l-design release says which tokens
  changed, so read it before a re-sync.
- `type` depends on two primitives, `color.wine.600` and `color.wine.300`. A
  re-sync that renames or removes either breaks the generator, which is the
  wanted failure.
- Strings and constants use status colours for a meaning they do not carry
  elsewhere. In code this reads as ordinary syntax colour, but the tokens
  should not be read as status in the theme's own UI.
- Revisit this decision when m3l-design ships a syntax role group. The theme
  then maps scopes to that group, and this record is superseded.
