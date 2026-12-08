/**
 * Terrazzo plugin that writes the iTerm2 colour presets (tracker: M3L-208).
 */
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { THEME_VARIANTS, buildVscodeTheme } from "../vscode/theme.js";
import {
  buildItermPreset,
  itermPresetFileName,
  renderItermColors,
} from "./preset.js";

/**
 * Creates the Terrazzo plugin that, at build time, resolves each theme
 * variant, builds its VS Code workbench colours and writes
 * `iterm2/m3l-<variant>.itermcolors` under the configured `outDir`. Errors
 * from the resolver or the builders propagate.
 *
 * @returns a Terrazzo plugin named `m3l-iterm2-preset`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { iterm2PresetPlugin } from "./src/iterm2/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [iterm2PresetPlugin()],
 * });
 * ```
 */
export function iterm2PresetPlugin(): Plugin {
  return {
    name: "m3l-iterm2-preset",
    build({ resolver, outputFile }): void {
      for (const variant of THEME_VARIANTS) {
        const palette = paletteFromTokens(resolver.apply({ theme: variant }));
        const { colors } = buildVscodeTheme(palette, variant);
        outputFile(
          `iterm2/${itermPresetFileName(variant)}`,
          renderItermColors(buildItermPreset(colors)),
        );
      }
    },
  };
}
