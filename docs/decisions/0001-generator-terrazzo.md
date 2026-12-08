# Generate the themes with Terrazzo

- **Status:** accepted
- **Date:** 2026-12-08

## Context

`docs/design.md` names Terrazzo as the generator, on the condition that a first
spike shows it reads `m3l.resolver.json`, with plain TypeScript as the fallback.
The resolver is DTCG 2025.10. It has three sets and two modifiers: `theme`
(light, dark) and `motion` (default, reduced). Every target needs the light and
the dark palette from it.

The targets, from `docs/design.md`, are the VS Code colour theme, the shiki
theme, and the terminal and editor ports for Ghostty, iTerm2, Windows Terminal,
Zed and JetBrains.

## The spike

Run on 2026-12-08 against the vendored resolver from m3l-design 1.6.1, with
`@terrazzo/cli`, `@terrazzo/parser` and `@terrazzo/plugin-css` 2.11.0 on Node 26.

- `tokens: ["./design/source/dtcg/m3l.resolver.json"]` in `terrazzo.config.mjs`
  loads the resolver with no warnings or errors, and `tz build` builds 257 tokens.
- A small custom plugin called `resolver.apply({ theme: "light" })` and
  `resolver.apply({ theme: "dark" })` in its `build` hook and wrote every colour
  token to a JSON file. Each theme has 138 colour tokens, and 73 of them differ
  between light and dark.
- All 138 colours match `design/tokens.css` for both themes, including the one
  colour with alpha (`color.overlay.scrim`).
- `@terrazzo/plugin-css` with one permutation per theme wrote a `:root` block and
  a `[data-theme="dark"]` block.

Terrazzo has no plugin for any of the targets above. Each one is a custom plugin,
which is the "custom formatter" that `docs/design.md` already plans. The plugin
API gives every plugin the resolver, so a plugin can write any file format from
the light and dark palettes.

Sources: the [Terrazzo resolver guide](https://terrazzo.app/docs/guides/resolvers/)
and the [plugin API reference](https://terrazzo.app/docs/reference/plugin-api/).

## Options

- **Terrazzo.** It resolves the DTCG file, aliases and colour values for us, and
  it is MIT licensed. It adds a dev dependency that moves fast (2.x), and each
  target is still a plugin we write.
- **Plain TypeScript.** No dependency, but we would write and maintain our own
  resolver, alias and colour handling, which is the part the spike shows Terrazzo
  already gets right.

## Decision

Terrazzo. The spike shows it reads `m3l.resolver.json` and gives the light and
dark palettes exactly as m3l-design builds them, so the fallback is not needed.

## Consequences

- Each target is a Terrazzo plugin in this repository that reads
  `resolver.apply({ theme })`.
- Pin the Terrazzo packages to one exact version, because the resolver support
  and the plugin API are recent.
- Revisit if an m3l-design release changes the resolver in a way Terrazzo cannot
  load, or if Terrazzo drops or changes `resolver.apply`. Plain TypeScript stays
  the fallback.
