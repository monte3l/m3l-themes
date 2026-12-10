# M3L Themes

A light and a dark colour theme, a file icon theme and a product icon theme for VS Code, generated from the [m3l-design](https://design.monte3l.com) tokens and glyph set.

Both themes set every workbench colour key that VS Code documents, the syntax colours and the semantic token colours. CI checks their text colours at 4.5:1 contrast or better.

## Install

Install **M3L Themes** from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=monte3l.m3l-themes) or [Open VSX](https://open-vsx.org/extension/monte3l/m3l-themes), or from a terminal:

```sh
code --install-extension monte3l.m3l-themes
```

Then pick a theme:

1. Open the Command Palette and run **Preferences: Color Theme**.
2. Pick **M3L Light** or **M3L Dark**.

For the icons, run **Preferences: File Icon Theme** and pick **M3L Icons**, or **Preferences: Product Icon Theme** and pick **M3L Product**. The file icons keep their own colours with any colour theme. The product icon theme replaces 24 workbench and status icons, and the rest stay the built-in icons.

To install a `.vsix` file by hand, run **Extensions: Install from VSIX...** and pick the file.

## Two background shades on macOS

If part of the editor shows a slightly darker shade than the rest, the cause is VS Code's hardware-accelerated rendering, not the theme. Run **Preferences: Configure Runtime Arguments**, add `"disable-hardware-acceleration": true` to `argv.json`, then quit and reopen VS Code.

## Source

The themes are built from [monte3l/m3l-themes](https://github.com/monte3l/m3l-themes). Never edit the theme files in the extension: they are generated, and a change belongs in the generator.

## Icon

The icon is the MONTE3L logo. It is not under the MIT licence that covers the themes: `BRAND-LICENSE.md` in the extension gives its terms.
