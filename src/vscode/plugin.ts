/**
 * Terrazzo plugin that writes the VS Code colour themes.
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "./palette.js";
import { THEME_VARIANTS, buildVscodeTheme, themeFileName } from "./theme.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each
 * {@link THEME_VARIANTS} entry and writes `vscode/m3l-<variant>.json`
 * (two-space JSON, trailing newline) under the configured `outDir`. Errors
 * from the resolver or the theme builder propagate.
 *
 * @returns a Terrazzo plugin named `m3l-vscode-theme`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { vscodeThemePlugin } from "./src/vscode/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [vscodeThemePlugin()],
 * });
 * ```
 */
export function vscodeThemePlugin(): Plugin {
  return {
    name: "m3l-vscode-theme",
    build({ resolver, outputFile }): void {
      for (const variant of THEME_VARIANTS) {
        const palette = paletteFromTokens(resolver.apply({ theme: variant }));
        const theme = buildVscodeTheme(palette, variant);
        outputFile(
          `vscode/${themeFileName(variant)}`,
          `${JSON.stringify(theme, null, 2)}\n`,
        );
      }
    },
  };
}
