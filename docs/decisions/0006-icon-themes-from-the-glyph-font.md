# File and product icon themes come from the m3l-design glyph font

- **Status:** accepted
- **Date:** 2026-12-08
- **Deciders:** enri3l, giulmonte (tracker: M3L-58)

## Context

The vendored m3l-design (`v1.6.1`) has brand logos only, so no icon theme can be
built. m3l-design's `main` now has a glyph set, and its next release ships it:
38 outline glyphs on a 20 × 20 grid in `source/icons/`, an `icons.json`
manifest that lists each glyph's group, file and code point, and
`m3l-icons.woff`, an icon font of the same glyphs. A re-sync copies all of it to
`design/source/icons/`, under MIT like the rest of `design/source/**`. The
groups are `status` (4), `files` (5: file, folder and root folder, closed and
open), `kinds` (9 file kinds, each the file glyph with one mark) and
`workbench` (20, each named by its codicon ID).

VS Code has two icon theme kinds, and they take glyphs differently:

| Theme kind         | Glyph source                                                             | Colour                                                         |
| ------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Product icon theme | A font only, one glyph per icon ID through `fontCharacter`               | Set by the colour theme where the icon is shown                |
| File icon theme    | An image (`iconPath`, SVG recommended) or a font glyph (`fontCharacter`) | An image keeps its own colours. A font glyph takes `fontColor` |

Sources: the [File Icon Theme guide](https://code.visualstudio.com/api/extension-guides/file-icon-theme)
and the [Product Icon Theme guide](https://code.visualstudio.com/api/extension-guides/product-icon-theme),
read from `microsoft/vscode-docs` on 2026-12-08.

The m3l-design SVGs draw in `currentColor`. VS Code shows a file icon image as
a CSS `background-image` (`fileIconThemeData.ts` in `microsoft/vscode`, `main`
at `061a5af0c7b6`), and an image there cannot inherit the text colour, so a
`currentColor` stroke would not follow the theme. The same file has an
undocumented `usesCurrentColor` switch that draws images as masks in the text
colour. No guide mentions it, so this record does not rely on it.

For a product icon theme, VS Code falls back to its built-in codicon for any
icon ID the theme does not define (`_resolveIconDefinition` in
`productIconThemeData.ts`, same commit). A theme that covers only some IDs is
valid, and the rest keep the codicon look.

Icons are UI graphics, so `design/source/foundations/contrast.md` holds them to
3:1 against the surface they sit on, not the 4.5:1 for text.

## Options

- **Font glyphs for both themes.** One file, `m3l-icons.woff`, serves both. A
  file icon takes its colour from `fontColor`, which the generator sets from a
  token, with a `light` section for the light colour themes. Costs nothing
  upstream. The font has one colour per glyph, so a file kind is told apart by
  its mark, not by colour.
- **Coloured SVG copies for the file icon theme.** The generator rewrites
  `currentColor` to a token colour and writes a light and a dark copy of each
  glyph. Allows any colour per glyph, but doubles the files, and the copies are
  a second rendering of the set that can drift from the font.
- **SVGs with `currentColor` and the undocumented mask switch.** The icons
  would follow the list's text colour, like the built-in codicons. It relies on
  behaviour no guide describes, which could change in any VS Code release.

## Decision

Use the font for both themes, because it is the one route that VS Code
documents for both, and it keeps one rendering of the set.

**Packaging.** The existing extension contributes both themes next to the
colour themes, so one release publishes everything (decision 0003). The build
copies `design/source/icons/m3l-icons.woff` into the extension. The themes are
generated, never hand-written, and read `icons.json`, never the file names, so
a glyph added upstream needs no code change here.

| Theme              | ID                  | Label       | Content                                                                                                                                   |
| ------------------ | ------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| File icon theme    | `m3l-icons`         | M3L Icons   | `file`, `folder`, `folderExpanded`, `rootFolder` and `rootFolderExpanded` from the `files` group, and one definition per kind             |
| Product icon theme | `m3l-product-icons` | M3L Product | Each `workbench` glyph under its codicon ID as it is, and the `status` glyphs under the codicon IDs `info`, `pass`, `warning` and `error` |

**File kinds.** A table in the generator maps file names, extensions and
language IDs to the nine kinds. It prefers `languageIds`, which covers every
extension a language contributes, then `fileExtensions` (two-part ones such as
`test.ts` for tests) and `fileNames` (lock files, dotfiles). Anything unmapped
falls back to `file`. The table starts with the languages and files used across
the monte3l repositories, and grows by pull request.

**Colours.** Every glyph uses `color-text-secondary`, and the root folder uses
`color-accent-text`, set per theme through the `light` section. The contrast
gate checks each icon colour at 3:1 on `color-surface-subtle` (the side bar),
`color-surface-hover` and `color-surface-selected` (list rows), in both themes.

**Order of work.** Re-sync `design/` to the m3l-design release that ships the
glyph set, then generate the file icon theme, then the product icon theme,
each with its own tests and contrast pairs.

## Consequences

- A user who picks M3L Icons with another colour theme still gets the M3L
  icon colours, because a file icon theme does not read the colour theme.
- File kinds share one colour, so the set reads quieter than Seti-style themes.
  If m3l-design adds colour roles for file kinds, the generator can set a
  `fontColor` per kind without a new font.
- The product icon theme covers 24 IDs, so most of the workbench still shows
  codicons. Coverage grows as the `workbench` group grows upstream.
- The font's code points are fixed upstream and append-only, so a theme file
  generated today keeps working after a re-sync.
- Revisit this record if VS Code documents the `usesCurrentColor` mask mode, or
  if m3l-design ships a colour per glyph.
