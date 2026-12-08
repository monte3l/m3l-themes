/**
 * Terrazzo plugin that writes the Zed theme family.
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { ZED_THEME_FILE, buildZedThemeFamily } from "./theme.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each theme
 * variant and writes the one theme family file `zed/m3l.json` under the
 * configured `outDir`. Errors from the resolver or the theme builder
 * propagate.
 *
 * @returns a Terrazzo plugin named `m3l-zed-theme`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { zedThemePlugin } from "./src/zed/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [zedThemePlugin()],
 * });
 * ```
 */
export function zedThemePlugin(): Plugin {
  return {
    name: "m3l-zed-theme",
    build({ resolver, outputFile }): void {
      const light = paletteFromTokens(resolver.apply({ theme: "light" }));
      const dark = paletteFromTokens(resolver.apply({ theme: "dark" }));
      const family = buildZedThemeFamily({ light, dark });
      outputFile(
        `zed/${ZED_THEME_FILE}`,
        `${JSON.stringify(family, null, 2)}\n`,
      );
    },
  };
}
