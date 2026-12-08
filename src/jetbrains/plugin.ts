/**
 * Terrazzo plugin that writes the JetBrains colour schemes (tracker: M3L-211).
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { THEME_VARIANTS, buildVscodeTheme } from "../vscode/theme.js";
import {
  buildJetbrainsScheme,
  jetbrainsSchemeFileName,
  renderIcls,
} from "./scheme.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each theme
 * variant, builds its VS Code theme and writes `jetbrains/m3l-<variant>.icls`
 * under the configured `outDir`. Errors from the resolver or the builders
 * propagate.
 *
 * @returns a Terrazzo plugin named `m3l-jetbrains-scheme`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { jetbrainsSchemePlugin } from "./src/jetbrains/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [jetbrainsSchemePlugin()],
 * });
 * ```
 */
export function jetbrainsSchemePlugin(): Plugin {
  return {
    name: "m3l-jetbrains-scheme",
    build({ resolver, outputFile }): void {
      for (const variant of THEME_VARIANTS) {
        const palette = paletteFromTokens(resolver.apply({ theme: variant }));
        const theme = buildVscodeTheme(palette, variant);
        outputFile(
          `jetbrains/${jetbrainsSchemeFileName(variant)}`,
          renderIcls(buildJetbrainsScheme(theme)),
        );
      }
    },
  };
}
