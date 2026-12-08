# The ANSI palette comes from existing m3l-design scales

- **Status:** accepted
- **Date:** 2026-12-08
- **Deciders:** enri3l, giulmonte (tracker: M3L-51, M3L-59)

## Context

The terminal ports (Ghostty, iTerm2, Windows Terminal) need a 16-colour ANSI
palette in light and dark. The vendored m3l-design (`v1.6.1`) has six colour
scales: amber, blue, green, neutral, red and wine. It has no cyan or magenta
scale and no ANSI token group. The m3l-design roadmap lists an ANSI palette as
something m3l-themes needs, with no date and nobody assigned, and says that
until then the theme waits or maps colours itself.

Every ANSI colour that carries text must pass 4.5:1 against the terminal
background, as `design/source/foundations/contrast.md` requires for text.

## Options

- **Wait for upstream cyan and magenta scales or an ANSI group.** The colours
  would be designed once, in m3l-design. It costs an open-ended wait: nothing
  is planned upstream, so no terminal port can start.
- **Map the palette onto existing scales.** The ports can start now, and every
  colour except cyan is a token whose value m3l-design already publishes. It
  costs one derived colour: cyan has no scale, so it is computed from blue and
  green.
- **Pick new colours inside m3l-themes.** Full freedom, but the colours would
  sit outside the design system and drift from it on every re-sync.

## Decision

Map the palette onto existing scales. It is the only option that unblocks the
ports today without leaving the design system, and it is the same route the
syntax colours take (tracker: M3L-6).

The rules, applied the same way in both themes:

| Slot                     | Source                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Background               | `color-surface-default`                                                                                              |
| Foreground               | `color-text-primary`                                                                                                 |
| Red, green, yellow, blue | The status text tokens: danger, success, warning and info                                                            |
| Magenta                  | `color-accent-text`, because wine is the closest scale to magenta and is the brand accent                            |
| Cyan                     | The midpoint of the blue and green slots in OKLab. It is derived, not picked, so it follows both scales on a re-sync |
| Bright colours           | One step further from the background than the normal colour (see the tables)                                         |
| Black, white             | Neutral steps: the text tokens where one fits, otherwise the background-side steps                                   |

Bright cyan is the OKLab midpoint of the bright blue and bright green slots. In
dark, the scales have no step between 300 and 100, so bright red, green,
yellow and blue are the OKLab midpoint of the 300 and 100 steps.

### Light

Background `neutral.0` (#fefcfd), foreground `neutral.950` (#1a1617).

| Slot           | Source                                  | Hex     | On background | Under foreground |
| -------------- | --------------------------------------- | ------- | ------------: | ---------------: |
| black          | `color-text-primary` (neutral.950)      | #1a1617 |         17.55 |                  |
| red            | `color-status-danger-text` (red.700)    | #963730 |          7.12 |                  |
| green          | `color-status-success-text` (green.700) | #086d31 |          6.34 |                  |
| yellow         | `color-status-warning-text` (amber.700) | #7d4f0a |          6.86 |                  |
| blue           | `color-status-info-text` (blue.700)     | #065da0 |          6.67 |                  |
| magenta        | `color-accent-text` (wine.700)          | #692746 |         10.39 |                  |
| cyan           | midpoint of blue.700 and green.700      | #00686e |          6.41 |                  |
| white          | neutral.300                             | #cdc5c8 |    background |            10.60 |
| bright black   | `color-text-tertiary` (neutral.600)     | #6f6669 |          5.44 |                  |
| bright red     | red.800                                 | #782a25 |          9.53 |                  |
| bright green   | green.800                               | #005725 |          8.60 |                  |
| bright yellow  | amber.800                               | #643e07 |          9.20 |                  |
| bright blue    | blue.800                                | #054980 |          9.05 |                  |
| bright magenta | wine.800                                | #4f1a33 |         13.45 |                  |
| bright cyan    | midpoint of blue.800 and green.800      | #005357 |          8.66 |                  |
| bright white   | `color-surface-sunken` (neutral.150)    | #ece6e8 |    background |            14.56 |

### Dark

Background `neutral.1000` (#120e10), foreground `neutral.50` (#faf5f7).

| Slot           | Source                                   | Hex     | On background | Under foreground |
| -------------- | ---------------------------------------- | ------- | ------------: | ---------------: |
| black          | neutral.800                              | #3d3638 |    background |            10.92 |
| red            | `color-status-danger-text` (red.300)     | #fda297 |          9.85 |                  |
| green          | `color-status-success-text` (green.300)  | #89d298 |         10.71 |                  |
| yellow         | `color-status-warning-text` (amber.300)  | #ebb16c |         10.07 |                  |
| blue           | `color-status-info-text` (blue.300)      | #8ac3fe |         10.33 |                  |
| magenta        | `color-accent-text` (wine.400)           | #d1789e |          6.29 |                  |
| cyan           | midpoint of blue.300 and green.300       | #88cccd |         10.55 |                  |
| white          | `color-text-secondary` (neutral.300)     | #cdc5c8 |         11.33 |                  |
| bright black   | `color-text-tertiary` (neutral.400)      | #aba2a5 |          7.70 |                  |
| bright red     | midpoint of red.300 and red.100          | #ffc1b9 |         12.39 |                  |
| bright green   | midpoint of green.300 and green.100      | #aee2b7 |         13.10 |                  |
| bright yellow  | midpoint of amber.300 and amber.100      | #f5ca9a |         12.59 |                  |
| bright blue    | midpoint of blue.300 and blue.100        | #b1d7ff |         12.80 |                  |
| bright magenta | wine.300                                 | #e799b9 |          8.81 |                  |
| bright cyan    | midpoint of bright blue and bright green | #afdddc |         12.95 |                  |
| bright white   | `color-text-primary` (neutral.50)        | #faf5f7 |         17.76 |                  |

### Contrast

Ratios use the method in `contrast.md`. Every slot that carries text passes
4.5:1 on the background. The tightest are bright black in light (5.44) and
magenta in dark (6.29).

Three slots sit on the background side: white and bright white in light, and
black in dark. Programs use them mostly as backgrounds, for example for status
bars and selected rows, so they are checked under the foreground instead, and
each passes 4.5:1 there. Like `color-text-disabled`, they must not be the only
colour for readable text on the terminal background.

## Consequences

- The terminal ports can start once the generator exists (tracker: M3L-7). The
  generator reads these rules, computes the derived colours, and must fail
  when any slot drops below 4.5:1 after a re-sync.
- A change to a status, accent or text token in m3l-design changes the
  terminal colours too. Read each m3l-design release's changelog before a
  re-sync.
- Cyan is not a design-system colour. It is computed, so it moves with blue
  and green, but m3l-design does not check it. The generator's contrast check
  is the only gate on it.
- Red and yellow are the closest pair of chromatic colours, with an OKLab
  distance of about 0.08 in the normal set and 0.055 for bright red and bright
  yellow in dark. They differ by hue more than by lightness.
- Revisit this decision when m3l-design ships cyan and magenta scales or an
  ANSI group. The ports then use those, and this record is superseded.
