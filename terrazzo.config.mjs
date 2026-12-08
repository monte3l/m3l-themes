/**
 * Terrazzo config: resolves the vendored m3l-design tokens and runs one
 * plugin per target (decision 0002). `pnpm build` runs `tsc` first, then
 * `tz build`, so the plugins load from their compiled copies in `dist/`.
 * Node loads this file with a plain `import()`, with no TypeScript loader.
 */
import { URL } from "node:url";
import { defineConfig } from "@terrazzo/cli";

// A dynamic import, because `dist/` exists only after `tsc` has run: the lint
// lane checks this file without a build, and a static import would fail its
// path resolution there.
const { vscodeThemePlugin } = await import(
  new URL("./dist/vscode/plugin.js", import.meta.url).href
);
const { ghosttyThemePlugin } = await import(
  new URL("./dist/ghostty/plugin.js", import.meta.url).href
);
const { iterm2PresetPlugin } = await import(
  new URL("./dist/iterm2/plugin.js", import.meta.url).href
);
const { zedThemePlugin } = await import(
  new URL("./dist/zed/plugin.js", import.meta.url).href
);
const { windowsTerminalThemePlugin } = await import(
  new URL("./dist/windows-terminal/plugin.js", import.meta.url).href
);
const { jetbrainsSchemePlugin } = await import(
  new URL("./dist/jetbrains/plugin.js", import.meta.url).href
);
const { vscodeIconThemesPlugin } = await import(
  new URL("./dist/vscode-icons/plugin.js", import.meta.url).href
);

export default defineConfig({
  tokens: ["./design/source/dtcg/m3l.resolver.json"],
  outDir: "./dist/themes/",
  plugins: [
    vscodeThemePlugin(),
    ghosttyThemePlugin(),
    iterm2PresetPlugin(),
    zedThemePlugin(),
    windowsTerminalThemePlugin(),
    jetbrainsSchemePlugin(),
    vscodeIconThemesPlugin({
      manifest: new URL("./design/source/icons/icons.json", import.meta.url),
    }),
  ],
});
