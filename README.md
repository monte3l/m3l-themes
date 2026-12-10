# m3l-themes

[![verify](https://github.com/monte3l/m3l-themes/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/monte3l/m3l-themes/actions/workflows/verify.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/monte3l/m3l-themes/badge)](https://securityscorecards.dev/viewer/?uri=github.com/monte3l/m3l-themes)
[![REUSE status](https://api.reuse.software/badge/github.com/monte3l/m3l-themes)](https://api.reuse.software/info/github.com/monte3l/m3l-themes)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17333/badge)](https://www.bestpractices.dev/projects/17333)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/17333/baseline)](https://www.bestpractices.dev/projects/17333)

Themes that carry the monte3l look into the tools you read and write code in: VS Code, terminals, other editors and the code blocks on the monte3l sites. They are generated from the [m3l-design](https://design.monte3l.com) tokens, so a colour changes in one place. Docs at [themes.monte3l.com](https://themes.monte3l.com).

## Install

| Target                              | How                                                                                                                                                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VS Code                             | `code --install-extension monte3l.m3l-themes`, or search for **M3L Themes** in the Extensions view. From the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=monte3l.m3l-themes). |
| VSCodium and other Open VSX editors | Search for **M3L Themes** in the Extensions view. From [Open VSX](https://open-vsx.org/extension/monte3l/m3l-themes).                                                                                       |
| Ghostty, iTerm2, Windows Terminal   | `npx @monte3l/themes install <terminal>` (see [Install a terminal theme with one command](#install-a-terminal-theme-with-one-command)).                                                                     |
| Zed, JetBrains IDEs                 | Copy the file from this repository (see [Zed theme](#zed-theme) and [JetBrains colour schemes](#jetbrains-colour-schemes)).                                                                                 |
| Shiki code blocks                   | `pnpm add -D @monte3l/themes shiki` from [npm](https://www.npmjs.com/package/@monte3l/themes) (see [Shiki theme](#shiki-theme)).                                                                            |

Every release also attaches the attested `.vsix` file to its [GitHub release](https://github.com/monte3l/m3l-themes/releases).

## Who is this for

- **VS Code users** who want a light and dark theme that matches monte3l.
- **Terminal and editor users** who want the same palette in Ghostty, iTerm2, Windows Terminal, Zed or JetBrains.
- **Site maintainers** who want the same theme for shiki code blocks on the `*.monte3l.com` sites.
- **m3l-design maintainers** who want to see the tokens compiled to real targets, with a contrast check on text colours.

## Requirements

- **Node.js 22.13 or later.** The version used here is pinned in `.node-version`
  (26, the Active LTS), and CI also runs the full check on Node 24 and 22.
- **pnpm.** The version is pinned in `packageManager` in `package.json`.

## VS Code theme

The extension adds two colour themes, **M3L Light** and **M3L Dark**. Each sets every workbench colour key that VS Code documents, the TextMate scopes for nine syntax roles, and semantic token colours.

![A TypeScript sample in M3L Light](docs/images/vscode-light.png)

![The same sample in M3L Dark](docs/images/vscode-dark.png)

These previews show the editor colours only. They were rendered with shiki from the built theme files, not taken in VS Code, so the workbench around the editor is not shown.

### Icon themes

The extension also adds a file icon theme and a product icon theme, drawn from the m3l-design glyph font ([decision 0006](docs/decisions/0006-icon-themes-from-the-glyph-font.md)).

| Theme              | Pick it with                        | Label       | What it covers                                                                                                                                                              |
| ------------------ | ----------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File icon theme    | **Preferences: File Icon Theme**    | M3L Icons   | Files, folders, the workspace root folder and nine file kinds: code, markup, data, docs, image, config, lock, test and archive                                              |
| Product icon theme | **Preferences: Product Icon Theme** | M3L Product | 20 workbench icons, such as the activity bar views, the view actions and the chevrons, and the info, pass, warning and error status icons. Every other icon stays a codicon |

File icons use the secondary text colour, and the root folder the accent text colour, with separate light and dark colours. A file icon theme does not read the colour theme, so these colours apply with any colour theme. Product icons take their colour from the colour theme, like the codicons. Which files get which kind is the `FILE_KINDS` table in `src/vscode-icons/file-kinds.ts`. A file nothing matches shows the plain file icon.

### Install

Install **M3L Themes** from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=monte3l.m3l-themes), or from [Open VSX](https://open-vsx.org/extension/monte3l/m3l-themes) in VSCodium and the other editors that use it:

```sh
code --install-extension monte3l.m3l-themes
```

Then run **Preferences: Color Theme** and pick **M3L Light** or **M3L Dark**.

### Install a build from CI

To try a change on `main` before it is released, every run of the [verify workflow](https://github.com/monte3l/m3l-themes/actions/workflows/verify.yml) packages the theme as a `.vsix` file and keeps it for 14 days, so you can install it by hand.

1. Open a recent run on `main` and download the **m3l-themes-vsix** artifact. It is a zip file with `m3l-themes.vsix` inside. With the GitHub CLI, `gh run download <run-id> --repo monte3l/m3l-themes --name m3l-themes-vsix` downloads and unzips it in one step.
2. In VS Code, run **Extensions: Install from VSIX...** from the Command Palette and pick `m3l-themes.vsix`. From a terminal, `code --install-extension m3l-themes.vsix` does the same.
3. Run **Preferences: Color Theme** and pick **M3L Light** or **M3L Dark**.

To remove it, uninstall **M3L Themes** from the Extensions view.

### Two background shades on macOS

On some Macs, VS Code paints part of the editor in a slightly darker, more purple shade than the rest, for example in a new empty tab. The theme sets one colour for the whole editor, and the same block appears with a built-in theme given the same background colour. The cause is VS Code's hardware-accelerated rendering, which a tinted dark background makes visible, while a neutral grey hides it.

To fix it, turn hardware acceleration off:

1. Run **Preferences: Configure Runtime Arguments** from the Command Palette. It opens `argv.json`.
2. Add `"disable-hardware-acceleration": true`.
3. Quit VS Code fully and open it again.

The editor settings `editor.experimentalGpuAcceleration` and `editor.minimap.enabled`, and the `force-color-profile` runtime argument, do not change it.

### Build it yourself

```sh
pnpm build          # writes dist/themes/vscode/ and dist/themes/vscode-icons/
pnpm package:vsix   # stages the extension and writes out/m3l-themes.vsix
```

`pnpm package:vsix` needs the build first. It packages the extension with `vsce package` and never publishes it, because `release.yml` publishes to both registries as a release step ([decision 0003](docs/decisions/0003-publish-both-registries.md)). The theme files are also exported from the npm package as `@monte3l/themes/vscode/light.json` and `@monte3l/themes/vscode/dark.json`, which is how shiki uses them (see [Shiki theme](#shiki-theme)).

Never edit a generated theme file. A change belongs in the generator under `src/vscode/` or `src/vscode-icons/`, and a hand edit is lost on the next build.

### Where the colours come from

Every colour is an m3l-design token from the vendored copy in `design/`. No colour is picked inside this repository, apart from the alphas that VS Code needs for translucent highlights.

| Part of the theme                                              | Source in the code                                         | Decision                                                                        |
| -------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| The generator: one Terrazzo plugin reads `m3l.resolver.json`   | `src/vscode/plugin.ts`, `terrazzo.config.mjs`              | [0002](docs/decisions/0002-generator-terrazzo.md)                               |
| Syntax colours: TextMate scopes and semantic tokens            | `src/vscode/syntax.ts`                                     | [0001](docs/decisions/0001-syntax-colours-from-existing-roles.md)               |
| Workbench colours: all 971 documented keys, with their alphas  | `src/vscode/workbench-colors.ts`, `vscode/color-keys.json` | [0005](docs/decisions/0005-workbench-colours-from-semantic-roles.md) (proposed) |
| Terminal colours: the 16 `terminal.ansi*` keys                 | `src/vscode/workbench-colors.ts`                           | [0004](docs/decisions/0004-ansi-palette-from-existing-scales.md)                |
| File icon colours: `color.text.secondary`, `color.accent.text` | `src/vscode-icons/themes.ts`                               | [0006](docs/decisions/0006-icon-themes-from-the-glyph-font.md)                  |

A colour changes in m3l-design first. Re-sync `design/` to the new release, rebuild, and the theme follows.

### The contrast gate

`pnpm check:contrast` builds the themes, then fails if a text colour it checks is below 4.5:1 on what it sits on, in either theme. It checks these sets:

- **Syntax colours.** The nine roles in `SYNTAX_ROLES` (`bin/lib/contrast.mjs`) on every surface in `SURFACES`, read from the tokens. A test keeps `SYNTAX_ROLES` equal to the mapping in `src/vscode/syntax.ts`, so a new role is added in both places and in decision 0001.
- **Workbench text.** Every pair in `TEXT_PAIRS` (`src/vscode/workbench-colors.ts`), read from the built theme files. A pair names a text key and the background keys under it, from the bottom layer up, so a translucent highlight is checked over the surface it covers. A pair can be limited to one theme.
- **Syntax colours on highlights.** Every pair in `SYNTAX_HIGHLIGHT_PAIRS` (`src/vscode/workbench-colors.ts`): each syntax role on each highlight that code keeps its syntax colours on, read from the built theme's `tokenColors` ([decision 0007](docs/decisions/0007-highlights-capped-for-syntax-colours.md)). Reported as the `vscode-syntax` set.
- **Ghostty.** Every pair in `GHOSTTY_TEXT_PAIRS` (`src/ghostty/theme.ts`), read from the built Ghostty theme files (see [Ghostty theme](#ghostty-theme)).
- **iTerm2 presets.** Every pair in `ITERM2_TEXT_PAIRS` (`src/iterm2/preset.ts`), read from the built presets. See [iTerm2 presets](#iterm2-presets).
- **Zed.** Every pair in `ZED_TEXT_PAIRS` (`src/zed/theme.ts`), read from the built Zed theme family (see [Zed theme](#zed-theme)).
- **Windows Terminal.** Every pair in `WINDOWS_TERMINAL_TEXT_PAIRS` (`src/windows-terminal/scheme.ts`), read from the built schemes (see [Windows Terminal schemes](#windows-terminal-schemes)).
- **JetBrains.** Every pair in `JETBRAINS_TEXT_PAIRS` (`src/jetbrains/scheme.ts`), read from the built colour schemes (see [JetBrains colour schemes](#jetbrains-colour-schemes)).
- **File icons.** Every glyph colour of the built file icon theme on each background in `FILE_ICON_BACKGROUNDS` (`src/vscode-icons/themes.ts`): the side bar, its hover and selection rows, the editor tabs and the Quick Open list. Icons are UI graphics, so the floor is 3:1, not 4.5:1. `bin/check-icon-contrast.mjs` runs this set after the text sets, and reports it as `file-icons`.

When you add or remap a workbench key that VS Code draws text with, add a `TEXT_PAIRS` entry for every background it can sit on:

```ts
{ fg: "editorHoverWidget.foreground", bg: ["editorHoverWidget.background"] },
{ fg: "editor.foreground", bg: ["editor.background", "editor.selectionBackground"] },
```

Then run `pnpm check:contrast`. Fix a failing pair by choosing another token in the mapping, never by removing the pair or lowering the floor.

## Shiki theme

The npm package `@monte3l/themes` ships the light and dark VS Code theme files and nothing else. Shiki loads a VS Code theme as it is, so the code blocks on the `*.monte3l.com` sites get the same colours as the editor, with no second colour mapping. Shiki reads the TextMate scopes and the editor background and foreground, and ignores semantic tokens.

```sh
pnpm add -D @monte3l/themes shiki
```

```js
import { createHighlighter } from "shiki";
import light from "@monte3l/themes/vscode/light.json" with { type: "json" };
import dark from "@monte3l/themes/vscode/dark.json" with { type: "json" };

const highlighter = await createHighlighter({
  themes: [light, dark],
  langs: ["typescript"],
});

const html = highlighter.codeToHtml("const answer = 42;", {
  lang: "typescript",
  themes: { light: light.name, dark: dark.name },
});
```

`tests/shiki-theme.test.ts` renders a sample with shiki in each theme and checks the colours against the table in [decision 0001](docs/decisions/0001-syntax-colours-from-existing-roles.md).

`release.yml` publishes the package to npm through npm trusted publishing, with provenance.

## Install a terminal theme with one command

The npm package carries an install command for Ghostty, iTerm2 and Windows Terminal. It copies the theme into the place the terminal reads it from and, where the terminal allows, makes it the active theme. It needs only Node.js, with no other dependency.

```sh
npx @monte3l/themes install ghostty            # light and dark, follows the system appearance
npx @monte3l/themes install iterm2 --dark      # only the dark colours
npx @monte3l/themes install windows-terminal --dry-run
```

| Option      | Effect                                                          |
| ----------- | --------------------------------------------------------------- |
| `--both`    | Light and dark, switched by the system appearance. The default. |
| `--light`   | The light theme only.                                           |
| `--dark`    | The dark theme only.                                            |
| `--dry-run` | Prints what would change and writes nothing.                    |

Every changed file is printed with its path. Before it changes a file that already exists, the command saves a copy as `<file>.m3l-backup-<time>`, so you can always go back. The copy sits next to the file, except for files in a folder the terminal reads in full (the Ghostty `themes` folder and the iTerm2 `DynamicProfiles` folder): those copies go to an `m3l-backups` folder beside it, so the terminal never loads them. A file that is a symbolic link stays a link, and its permissions are kept. Running it again changes nothing and reports each file as `unchanged`.

| Terminal         | Systems      | What the command writes                                                                                                                                                                                                                                                                                     |
| ---------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ghostty          | macOS, Linux | The theme files into `$XDG_CONFIG_HOME/ghostty/themes/` (`~/.config/ghostty/themes/` by default), and a `theme =` line in the config file Ghostty uses. An existing `theme =` line is replaced, and every other line is kept.                                                                               |
| iTerm2           | macOS        | A Dynamic Profile named **M3L** (or **M3L Light** or **M3L Dark**) in `~/Library/Application Support/iTerm2/DynamicProfiles/m3l.plist`. Your iTerm2 preferences file is not touched, so make the profile your default by hand (below).                                                                      |
| Windows Terminal | Windows      | The schemes as a fragment in `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\m3l-themes\m3l.json`, and `profiles.defaults.colorScheme` in each `settings.json` it finds (stable, Preview and unpackaged installs). A `settings.json` whose `profiles` is a list, the old format, is skipped and named. |

> [!NOTE]
> Two steps stay manual. In iTerm2, open **Settings > Profiles**, select the M3L profile, then **Other Actions > Set as Default**. In Windows Terminal, a profile that sets its own `colorScheme` keeps it; the command lists those profiles. Windows Terminal also drops comments when the command rewrites `settings.json`, so they are only in the backup. In Ghostty, a `theme` line in a file loaded with `config-file` comes later and wins over the line the command writes.

From a clone, build first and run the same command with `node dist/install/bin.js install <terminal>`.

## Ghostty theme

Two [Ghostty](https://ghostty.org) themes, `m3l-light` and `m3l-dark`, are in `ghostty/`. Each sets the 16 ANSI colours, the background and foreground, the cursor and the selection.

### Install

Run `npx @monte3l/themes install ghostty` (see [Install a terminal theme with one command](#install-a-terminal-theme-with-one-command)). To install by hand, copy both files into `~/.config/ghostty/themes/` (or `$XDG_CONFIG_HOME/ghostty/themes/`), then set the theme in your Ghostty config. Ghostty switches between them with the system appearance:

```ini
theme = light:m3l-light,dark:m3l-dark
```

### Where the colours come from

Every Ghostty colour is the VS Code `terminal.*` colour of the same theme, read from `WORKBENCH_COLORS`, so the two targets share one ANSI mapping ([decision 0004](docs/decisions/0004-ansi-palette-from-existing-scales.md)). Ghostty takes only opaque colours, so the selection background, which VS Code draws translucent, is composited over the terminal background.

| Ghostty option         | VS Code colour                                 |
| ---------------------- | ---------------------------------------------- |
| `palette = 0` to `15`  | The 16 `terminal.ansi*` colours, in ANSI order |
| `background`           | `terminal.background`                          |
| `foreground`           | `terminal.foreground`                          |
| `cursor-color`         | `terminalCursor.foreground`                    |
| `cursor-text`          | `terminalCursor.background`                    |
| `selection-background` | `terminal.selectionBackground`, composited     |
| `selection-foreground` | `terminal.selectionForeground`                 |

The mapping is `GHOSTTY_COLORS` in `src/ghostty/theme.ts`, and the Terrazzo plugin is `src/ghostty/plugin.ts`.

### Update the committed files

The files in `ghostty/` are generated and committed, so they can be installed without a build. Never edit them by hand. After a change to the generator or a re-sync of `design/`:

```sh
pnpm build                              # writes dist/themes/ghostty/m3l-light and m3l-dark
cp dist/themes/ghostty/m3l-* ghostty/
```

A test fails while the committed files differ from what the generator writes, and `pnpm check:contrast` checks the built files.

## iTerm2 presets

Two colour presets, `iterm2/m3l-light.itermcolors` and `iterm2/m3l-dark.itermcolors`, carry the same terminal colours as the VS Code theme: the 16 ANSI colours of [decision 0004](docs/decisions/0004-ansi-palette-from-existing-scales.md), the background and foreground, the cursor, the selection and the link colour.

Run `npx @monte3l/themes install iterm2` to add them as a Dynamic Profile (see [Install a terminal theme with one command](#install-a-terminal-theme-with-one-command)). To import a preset by hand:

1. Download the preset you want from the `iterm2/` folder.
2. In iTerm2, open **Settings > Profiles > Colors**, open **Color Presets...**, pick **Import...** and choose the file. Import both to have both.
3. Pick **m3l-light** or **m3l-dark** from the same **Color Presets...** menu.

The presets are generated, never edited by hand. `pnpm build` writes them to `dist/themes/iterm2/` from `src/iterm2/`, which reads the terminal colours of the built VS Code theme, so the two never drift apart. The copies in `iterm2/` are committed so that they can be downloaded without a build, and a test fails when they differ from a fresh build. After a change, run `pnpm build` and copy `dist/themes/iterm2/*.itermcolors` to `iterm2/`.

iTerm2 draws every preset colour opaque, so the translucent VS Code selection colour is composited over the background first. `pnpm check:contrast` checks every pair in `ITERM2_TEXT_PAIRS` (`src/iterm2/preset.ts`) on the built presets: each ANSI colour that carries text on the background, the foreground on the three ANSI colours that sit on the background side, the cursor text on the cursor, the selected text on the selection and the link colour on the background.

## Zed theme

One [Zed](https://zed.dev) theme family, `zed/m3l.json`, holds two themes: `M3L Light` and `M3L Dark`. Each sets the UI colours, the status and version control colours, the syntax colours, the collaborator colours and the built-in terminal palette.

### Install

Copy `zed/m3l.json` into `~/.config/zed/themes/` on macOS and Linux, or `%USERPROFILE%\AppData\Roaming\Zed\themes\` on Windows. Then pick the themes in your Zed settings, so Zed follows the system appearance:

```json
{
  "theme": {
    "mode": "system",
    "light": "M3L Light",
    "dark": "M3L Dark"
  }
}
```

### Where the colours come from

Zed has its own colour keys, so each one names the VS Code colour it copies. The Zed theme then follows the VS Code workbench mapping ([decision 0005](docs/decisions/0005-workbench-colours-from-semantic-roles.md)), the syntax roles ([decision 0001](docs/decisions/0001-syntax-colours-from-existing-roles.md)) and the ANSI palette ([decision 0004](docs/decisions/0004-ansi-palette-from-existing-scales.md)), and cannot drift from them.

| Zed colours                                           | Source                                                                                                                                                                                                            |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI, editor, terminal and version control keys         | The VS Code workbench colour named in `ZED_COLORS`, for example `editor.background`                                                                                                                               |
| `terminal.ansi.*` and `terminal.ansi.bright_*`        | The 16 VS Code `terminal.ansi*` colours                                                                                                                                                                           |
| `terminal.ansi.dim_*`                                 | The normal ANSI colour of the same name, because no dimmer step keeps 4.5:1                                                                                                                                       |
| Status keys (`error`, `created`, `hint` and the rest) | The m3l status tokens directly, because VS Code has no matching key. The neutral states (`hidden`, `hint`, `ignored`, `predictive`, `unreachable`) use the tertiary text, subtle surface and subtle border tokens |
| `players`                                             | The cursor and selection for you, then the info, success, warning and danger text colours for collaborators                                                                                                       |
| `syntax`                                              | One of the nine syntax roles per Zed highlight name, in `ZED_SYNTAX`                                                                                                                                              |

Zed reads translucent colours, so the theme keeps them as `#rrggbbaa`. The 16 vim mode colours stay unset (`ZED_UNSET_KEYS`): Zed's default for them is transparent, which keeps the editor's own mode indicator. The key list is Zed's theme schema v0.2.0, as `crates/settings_content/src/theme.rs` on Zed's main branch defined it on 2026-12-08, and the tests pin it in `tests/helpers/zed-style-keys.json`. The mapping is in `src/zed/theme.ts`, and the Terrazzo plugin is `src/zed/plugin.ts`.

### Update the committed file

`zed/m3l.json` is generated and committed, so it can be installed without a build. Never edit it by hand. After a change to the generator or a re-sync of `design/`:

```sh
pnpm build                       # writes dist/themes/zed/m3l.json
cp dist/themes/zed/m3l.json zed/
```

A test fails while the committed file differs from what the generator writes, and `pnpm check:contrast` checks the built file.

## Windows Terminal schemes

Two [Windows Terminal](https://learn.microsoft.com/windows/terminal/customize-settings/color-schemes) colour schemes, **M3L Light** and **M3L Dark**, are in `windows-terminal/m3l.json`. Each sets the 16 ANSI colours, the background and foreground, the cursor and the selection.

### Install

Run `npx @monte3l/themes install windows-terminal` (see [Install a terminal theme with one command](#install-a-terminal-theme-with-one-command)). To install by hand: the file is a [JSON fragment extension](https://learn.microsoft.com/windows/terminal/json-fragment-extensions). Copy it to `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\m3l-themes\m3l.json` and restart Windows Terminal, and both schemes appear in its settings. To install by hand instead, copy the two objects in its `schemes` array into the `schemes` array of your `settings.json`.

To follow the app theme, give a profile both schemes:

```json
"colorScheme": { "light": "M3L Light", "dark": "M3L Dark" }
```

### Where the colours come from

Every Windows Terminal colour is the VS Code `terminal.*` colour of the same theme, read from `WORKBENCH_COLORS`, so the two targets share one ANSI mapping ([decision 0004](docs/decisions/0004-ansi-palette-from-existing-scales.md)). Windows Terminal takes only opaque colours, so the selection background, which VS Code draws translucent, is composited over the terminal background.

| Scheme property                | VS Code colour                                              |
| ------------------------------ | ----------------------------------------------------------- |
| `black` to `white`             | The 8 normal `terminal.ansi*` colours (`purple` is magenta) |
| `brightBlack` to `brightWhite` | The 8 bright `terminal.ansiBright*` colours                 |
| `background`                   | `terminal.background`                                       |
| `foreground`                   | `terminal.foreground`                                       |
| `cursorColor`                  | `terminalCursor.foreground`                                 |
| `selectionBackground`          | `terminal.selectionBackground`, composited                  |

The mapping is `WINDOWS_TERMINAL_COLORS` in `src/windows-terminal/scheme.ts`, and the Terrazzo plugin is `src/windows-terminal/plugin.ts`. A scheme has no selection foreground, so selected text keeps the foreground colour, and the gate checks it on the selection background.

### Update the committed file

`windows-terminal/m3l.json` is generated and committed, so it can be installed without a build. Never edit it by hand. After a change to the generator or a re-sync of `design/`:

```sh
pnpm build                                                   # writes dist/themes/windows-terminal/m3l.json
cp dist/themes/windows-terminal/m3l.json windows-terminal/
```

A test fails while the committed file differs from what the generator writes, and `pnpm check:contrast` checks the built file.

## JetBrains colour schemes

Two editor colour schemes, `jetbrains/m3l-light.icls` and `jetbrains/m3l-dark.icls`, work in IntelliJ IDEA and the other JetBrains IDEs. They set the editor colours, the syntax colours and the console colours, the 16 ANSI colours included. They do not change the IDE's interface theme, and they are not packaged as a plugin yet.

### Install

1. Download the scheme you want from the `jetbrains/` folder.
2. In the IDE, open **Settings > Editor > Color Scheme**, click the gear icon next to the scheme list and pick **Import Scheme...**, then choose the file.
3. Pick **M3L Light** or **M3L Dark** from the scheme list.

### Where the colours come from

The schemes copy the colours of the built VS Code theme, so they follow the syntax roles ([decision 0001](docs/decisions/0001-syntax-colours-from-existing-roles.md)), the ANSI palette ([decision 0004](docs/decisions/0004-ansi-palette-from-existing-scales.md)) and the workbench mapping ([decision 0005](docs/decisions/0005-workbench-colours-from-semantic-roles.md)) without a second mapping. `JETBRAINS_COLORS` names the VS Code colour behind each editor colour, and `JETBRAINS_ATTRIBUTES` names the syntax role or VS Code colour behind each text attribute. Both are in `src/jetbrains/scheme.ts`, and the Terrazzo plugin is `src/jetbrains/plugin.ts`.

The light scheme inherits from **Default** and the dark one from **Darcula**, so every attribute the schemes leave unset keeps its parent's colour. That includes the language-specific keys the parent sets itself, such as the XML and HTML tag colours in Darcula.

A JetBrains scheme stores opaque colours only, so each translucent VS Code colour is composited first: over the editor background, or over the terminal background for the console colours.

`pnpm check:contrast` checks every pair in `JETBRAINS_TEXT_PAIRS` on the built schemes:

- each text attribute on the editor background;
- the editor text on the caret row, the selections, the search results, the identifier highlights and the matched brace;
- every syntax role on the caret row, the selections, the identifier highlights and the matched brace ([decision 0007](docs/decisions/0007-highlights-capped-for-syntax-colours.md)). Search results repaint their text with the VS Code find-match colours, as VS Code does, so the syntax colours are not checked there;
- the line numbers on the gutter;
- the console output and each ANSI colour that carries text on the console background, and the console text on the three ANSI colours that sit on the background side.

### Update the committed files

The `.icls` files are generated and committed, so they can be imported without a build. Never edit them by hand. After a change to the generator or a re-sync of `design/`:

```sh
pnpm build                       # writes dist/themes/jetbrains/m3l-*.icls
cp dist/themes/jetbrains/m3l-*.icls jetbrains/
```

A test fails while the committed files differ from what the generator writes.

## Working on this repo

```sh
pnpm install                                    # also installs the git hooks
pnpm verify                                     # every check CI runs, locally
node design/source/docs-kit/build.mjs --check   # docs site and its parity checks
```

See [`CONTRIBUTING.md`](https://github.com/monte3l/.github/blob/main/CONTRIBUTING.md) for the pull request workflow.

### Project docs

- [`CONTRIBUTING.md`](https://github.com/monte3l/.github/blob/main/CONTRIBUTING.md) -- how to contribute.
- [`SECURITY.md`](SECURITY.md) -- reporting a vulnerability.
- [`ROADMAP.md`](ROADMAP.md) -- what is next, what is planned and what is unchecked.
- [`docs/design.md`](docs/design.md) -- goals, non-goals and approach.
- [`docs/assurance-case.md`](docs/assurance-case.md) -- the security assurance case and threat model.

## License

[MIT](LICENSE).
