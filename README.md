# m3l-themes

[![verify](https://github.com/monte3l/m3l-themes/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/monte3l/m3l-themes/actions/workflows/verify.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/monte3l/m3l-themes/badge)](https://securityscorecards.dev/viewer/?uri=github.com/monte3l/m3l-themes)
[![REUSE status](https://api.reuse.software/badge/github.com/monte3l/m3l-themes)](https://api.reuse.software/info/github.com/monte3l/m3l-themes)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17333/badge)](https://www.bestpractices.dev/projects/17333)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/17333/baseline)](https://www.bestpractices.dev/projects/17333)

Themes that carry the monte3l look into the tools you read and write code in: VS Code, terminals, other editors and the code blocks on the monte3l sites. They are generated from the [m3l-design](https://design.monte3l.com) tokens, so a colour changes in one place. Docs at [themes.monte3l.com](https://themes.monte3l.com).

> [!NOTE]
> Pre-release. Nothing is published yet, and the themes are still being built.

## Who is this for

- **VS Code users** who want a light and dark theme that matches monte3l.
- **Terminal and editor users** who want the same palette in Ghostty, iTerm2, Windows Terminal, Zed or JetBrains.
- **Site maintainers** who want the same theme for shiki code blocks on the `*.monte3l.com` sites.
- **m3l-design maintainers** who want to see the tokens compiled to real targets, with a contrast check on text colours.

## Requirements

- **Node.js 22.13 or later.** The version used here is pinned in `.node-version`
  (26, the Active LTS), and CI also runs the full check on Node 24 and 22.
- **pnpm.** The version is pinned in `packageManager` in `package.json`.

## Quick start

Nothing is published yet, so build the VS Code theme from source and install it by hand:

```sh
pnpm install
pnpm build              # generates the light and dark themes into dist/
pnpm package:vsix       # packages them as out/m3l-themes.vsix
code --install-extension out/m3l-themes.vsix
```

Then run **Preferences: Color Theme** from the Command Palette and pick **M3L Light** or **M3L Dark**.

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
