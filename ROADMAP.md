---
reviewed: 2026-11-30
---

# Roadmap

What m3l-themes intends to do, and not do, over roughly the next year. It lists what
is still ahead. What has shipped is in the git history and the GitHub releases.
Work that can be closed is a GitHub issue, linked from here. Statements that
stay true until something changes are written here.

## Now

Nothing is under way. The repository is scaffolded and no work has started.

## Next 12 months

In the order the project expects to do them. None is an issue yet, because nobody has committed to one.

1. **VS Code colour theme.** Light and dark, with workbench colours, TextMate scopes and semantic tokens, generated from the m3l-design tokens.
2. **shiki theme on npm.** The same theme JSON, for code blocks on the `*.monte3l.com` sites.
3. **Terminal and editor ports.** Ghostty, iTerm2, Windows Terminal, Zed and JetBrains.
4. **Contrast gate.** A CI check of the theme colours against `foundations/contrast.md`, with 4.5:1 for text.
5. **Publishing.** The VS Code Marketplace and Open VSX, through Trusted Publishing.

The ports need the ANSI palette change in m3l-design (see Known limits). If it is not accepted, they wait and the other items go ahead without them.

## Known limits

- **No icon glyphs.** m3l-design has brand logos only. This affects anyone who wants a file or product icon theme, and neither is planned until a glyph set exists.
- **No 16-colour terminal palette.** m3l-design lacks cyan and magenta scales and an ANSI token group. This affects terminal users, and an upstream m3l-design release with either would change it.

## Unverified

| Claim                                                                                                              | Source                                                                                                                                                              | Date       |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Terrazzo reads `m3l.resolver.json` (DTCG 2025.10) and can generate every target from it                            | [Terrazzo resolver guide](https://terrazzo.app/docs/guides/resolvers/), which documents resolver support but was not run against this file                          | 2026-11-30 |
| The Marketplace accepts Trusted Publishing from GitHub Actions through `vsce --azure-credential` (2.26.1 or later) | [Microsoft announcement](https://developer.microsoft.com/blog/trusted-publishing-visual-studio-marketplace/), not tried here. Open VSX publishing was not looked at | 2026-11-30 |

## What this project will not do

- **Hand-edited theme files.** Everything is generated, and a hand edit is lost on the next build.
- **Fonts inside a theme.** A theme cannot set a font, and the toolchain baseline handles fonts.
