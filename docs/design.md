# m3l-themes: design

The one-page statement of what m3l-themes is for and how it will work. It is written before
the code, by the owner, and it is the first thing a later bootstrap or a new contributor
reads. Keep it short, and change it when a decision changes.

## Context

Before m3l-themes, nothing carried the m3l-design tokens into editors, terminals or code blocks, so the monte3l look stopped at the docs sites. Those sites also needed a shiki theme built from the tokens.

## Goals

- Generate every theme from the m3l-design tokens, copied by release tag and never a live dependency.
- Fail CI when a text colour pair falls below 4.5:1 against `foundations/contrast.md`.
- Publish the VS Code theme to the Marketplace and Open VSX, and the shiki theme to npm.

## Non-goals

- **Hand-edited theme files.** Everything is generated, and a hand edit is lost on the next build.
- **Fonts inside a theme.** A theme cannot set a font, and the toolchain baseline handles fonts.

## Users

- **VS Code users** who want a light and dark theme that matches monte3l.
- **Terminal and editor users** who want the same palette in Ghostty, iTerm2, Windows Terminal, Zed or JetBrains.
- **Site maintainers** who use the same theme for shiki code blocks on the `*.monte3l.com` sites.
- **m3l-design maintainers** who see the tokens compiled to real targets.

## Approach

Copy the m3l-design tokens by release tag, resolve them once through the DTCG resolver (`m3l.resolver.json`, with its light and dark `theme` modifier), then generate each target from that one palette with a custom formatter. The VS Code theme is the base: every other target takes its colours from the VS Code mapping in `src/vscode/`, so no target has a second mapping. The VS Code theme sets every documented workbench colour key from an m3l-design semantic token ([decision 0005](decisions/0005-workbench-colours-from-semantic-roles.md), proposed), and its syntax colours come from existing roles ([decision 0001](decisions/0001-syntax-colours-from-existing-roles.md)), which reach 4.5:1 on every highlight because the highlights are capped per theme ([decision 0007](decisions/0007-highlights-capped-for-syntax-colours.md)). The terminal ANSI palette maps onto existing scales, as [decision 0004](decisions/0004-ansi-palette-from-existing-scales.md) records. The generator is Terrazzo, because it reads `m3l.resolver.json` and gives the light and dark palettes exactly ([decision 0002](decisions/0002-generator-terrazzo.md)). Each target is a Terrazzo plugin, and plain TypeScript stays the fallback. Publishing uses Trusted Publishing, with the publisher name `monte3l`. enri3l and giulmonte own the VS Code colour theme.

## Open questions

- **Is the publisher name `monte3l` free?** Settled when the publisher is created on the Marketplace.
- **Icon themes.** A file and a product icon theme from the m3l-design glyph font, as [decision 0006](decisions/0006-icon-themes-from-the-glyph-font.md) records. Built once the vendored m3l-design has the glyph set.
