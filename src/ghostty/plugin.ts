/**
 * Terrazzo plugin that writes the Ghostty themes.
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { THEME_VARIANTS } from "../vscode/theme.js";
import { buildGhosttyTheme, ghosttyThemeName } from "./theme.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each theme
 * variant and writes `ghostty/m3l-<variant>` under the configured `outDir`.
 * Errors from the resolver or the theme builder propagate.
 *
 * @returns a Terrazzo plugin named `m3l-ghostty-theme`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { ghosttyThemePlugin } from "./src/ghostty/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [ghosttyThemePlugin()],
 * });
 * ```
 */
export function ghosttyThemePlugin(): Plugin {
  return {
    name: "m3l-ghostty-theme",
    build({ resolver, outputFile }): void {
      for (const variant of THEME_VARIANTS) {
        const palette = paletteFromTokens(resolver.apply({ theme: variant }));
        outputFile(
          `ghostty/${ghosttyThemeName(variant)}`,
          buildGhosttyTheme(palette, variant),
        );
      }
    },
  };
}
