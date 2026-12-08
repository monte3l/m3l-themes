---
reviewed: 2026-11-30
---

# Roadmap

What m3l-themes intends to do, and not do, over roughly the next year. It lists what
is still ahead. What has shipped is in the git history and the GitHub releases.
Work that can be closed is a GitHub issue, linked from here. Work the maintainers
track in their private tracker names its item as `tracker: KEY-12` instead. Statements
that stay true until something changes are written here.

## Now

- **VS Code colour theme** ([#9](https://github.com/monte3l/m3l-themes/issues/9)). Light and dark, with workbench colours, TextMate scopes and semantic tokens, generated from the m3l-design tokens. It starts with the Terrazzo spike ([#10](https://github.com/monte3l/m3l-themes/issues/10)) and needs a source for syntax colours ([#11](https://github.com/monte3l/m3l-themes/issues/11)). (tracker: M3L-8, M3L-7, M3L-6)

## Next 12 months

The numbered items are in the order the project expects to do them. None of them is an issue yet, because nobody has committed to one.

- **Triage the open OpenSSF Scorecard alerts** ([#13](https://github.com/monte3l/m3l-themes/issues/13)). Three code-scanning alerts are open and `SECURITY.md` records only two as accepted. Each is fixed, or dismissed with its reason added to the accepted findings table there. (tracker: M3L-4)

1. **shiki theme on npm.** The same theme JSON, for code blocks on the `*.monte3l.com` sites. (tracker: M3L-50)
2. **Terminal and editor ports.** Ghostty, iTerm2, Windows Terminal, Zed and JetBrains. (tracker: M3L-51)
3. **Contrast gate.** A CI check of the theme colours against `foundations/contrast.md`, with 4.5:1 for text. (tracker: M3L-52)
4. **Publishing.** The VS Code Marketplace and Open VSX, through Trusted Publishing. (tracker: M3L-53)

The terminal ports take their ANSI colours from the mapping in [decision 0002](docs/decisions/0002-ansi-palette-from-existing-scales.md) and start once the generator exists. The editor ports follow the VS Code theme.

## Known limits

- **No syntax colour roles.** m3l-design 1.6.0 says syntax-highlighting tokens are out of scope. This affects the VS Code theme's TextMate scopes and semantic tokens, and it is tracked in [#11](https://github.com/monte3l/m3l-themes/issues/11). An upstream role group, or a recorded mapping from existing scales, would change it. (tracker: M3L-6)
- **No icon glyphs.** m3l-design has brand logos only. This affects anyone who wants a file or product icon theme, and neither is planned until a glyph set exists. (tracker: M3L-58)
- **No 16-colour terminal palette.** m3l-design 1.6.1 has no cyan or magenta scale and no ANSI token group, so the terminal ports map the palette onto existing scales ([decision 0002](docs/decisions/0002-ansi-palette-from-existing-scales.md)). Magenta borrows the wine accent, and cyan is computed from blue and green, so m3l-design does not check it. An upstream ANSI group would replace the mapping. (tracker: M3L-59)

## Unverified

| Claim                                                                                                              | Source                                                                                                                                                                                                                        | Date       |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Terrazzo reads `m3l.resolver.json` (DTCG 2025.10) and can generate every target from it                            | [Terrazzo resolver guide](https://terrazzo.app/docs/guides/resolvers/), which documents resolver support but was not run against this file. Checked in [#10](https://github.com/monte3l/m3l-themes/issues/10), tracker: M3L-7 | 2026-11-30 |
| The Marketplace accepts Trusted Publishing from GitHub Actions through `vsce --azure-credential` (2.26.1 or later) | [Microsoft announcement](https://developer.microsoft.com/blog/trusted-publishing-visual-studio-marketplace/), not tried here. Open VSX publishing was not looked at (tracker: M3L-43)                                         | 2026-11-30 |
| The publisher name `monte3l` is free on the VS Code Marketplace and Open VSX                                       | `docs/design.md`, open questions. Nobody has tried to create the publisher (tracker: M3L-44)                                                                                                                                  | 2026-11-30 |

## What this project will not do

- **Hand-edited theme files.** Everything is generated, and a hand edit is lost on the next build.
- **Fonts inside a theme.** A theme cannot set a font, and the toolchain baseline handles fonts.
