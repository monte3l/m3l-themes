/**
 * Terrazzo plugin that writes the Windows Terminal colour schemes.
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { THEME_VARIANTS } from "../vscode/theme.js";
import {
  buildWindowsTerminalFragment,
  buildWindowsTerminalScheme,
} from "./scheme.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each theme
 * variant in order (light, then dark) and writes one JSON fragment extension,
 * `windows-terminal/m3l.json`, holding both schemes, under the configured
 * `outDir`. Errors from the resolver or the scheme builder propagate.
 *
 * @returns a Terrazzo plugin named `m3l-windows-terminal-theme`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { windowsTerminalThemePlugin } from "./src/windows-terminal/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [windowsTerminalThemePlugin()],
 * });
 * ```
 */
export function windowsTerminalThemePlugin(): Plugin {
  return {
    name: "m3l-windows-terminal-theme",
    build({ resolver, outputFile }): void {
      const schemes = THEME_VARIANTS.map((variant) =>
        buildWindowsTerminalScheme(
          paletteFromTokens(resolver.apply({ theme: variant })),
          variant,
        ),
      );
      outputFile(
        "windows-terminal/m3l.json",
        buildWindowsTerminalFragment(schemes),
      );
    },
  };
}
