/**
 * Terrazzo plugin that writes the VS Code file icon theme, the product icon
 * theme and their font (decision 0006, tracker: M3L-58).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "@terrazzo/parser";
import { paletteFromTokens } from "../vscode/palette.js";
import { parseIconManifest } from "./manifest.js";
import {
  ICON_THEME_FILES,
  buildFileIconTheme,
  buildProductIconTheme,
  fileIconColors,
} from "./themes.js";

/**
 * Options of {@link vscodeIconThemesPlugin}.
 *
 * @example
 * ```ts
 * import type { IconThemesPluginOptions } from "./plugin.js";
 *
 * const options: IconThemesPluginOptions = {
 *   manifest: new URL("./design/source/icons/icons.json", import.meta.url),
 * };
 * ```
 */
export interface IconThemesPluginOptions {
  /** The glyph manifest, `icons.json`; the font is read from the same folder. */
  readonly manifest: string | URL;
}

/**
 * Creates the Terrazzo plugin that, at build time, reads the glyph manifest
 * and writes `vscode-icons/m3l-icon-theme.json`,
 * `vscode-icons/m3l-product-icon-theme.json` and the icon font, byte for
 * byte, under the configured `outDir`. The file icon colours come from the
 * resolved light and dark tokens. A manifest that is not JSON throws a
 * TypeError naming the file. Errors from reading or validating the
 * manifest, reading the font, the resolver or the builders propagate.
 *
 * @param options - where the manifest is.
 * @returns a Terrazzo plugin named `m3l-vscode-icon-themes`.
 *
 * @example
 * ```ts
 * import { defineConfig } from "@terrazzo/cli";
 * import { vscodeIconThemesPlugin } from "./src/vscode-icons/plugin.js";
 *
 * export default defineConfig({
 *   tokens: ["./design/source/dtcg/m3l.resolver.json"],
 *   outDir: "./dist/themes/",
 *   plugins: [
 *     vscodeIconThemesPlugin({
 *       manifest: new URL("./design/source/icons/icons.json", import.meta.url),
 *     }),
 *   ],
 * });
 * ```
 */
export function vscodeIconThemesPlugin(
  options: IconThemesPluginOptions,
): Plugin {
  const manifestPath =
    options.manifest instanceof URL
      ? fileURLToPath(options.manifest)
      : options.manifest;
  return {
    name: "m3l-vscode-icon-themes",
    build({ resolver, outputFile }): void {
      const text = readFileSync(manifestPath, "utf8");
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new TypeError(`${manifestPath} is not valid JSON`);
      }
      const manifest = parseIconManifest(parsed);
      const font = readFileSync(
        path.join(path.dirname(manifestPath), manifest.font.file),
      );
      const colors = {
        light: fileIconColors(
          paletteFromTokens(resolver.apply({ theme: "light" })),
          "light",
        ),
        dark: fileIconColors(
          paletteFromTokens(resolver.apply({ theme: "dark" })),
          "dark",
        ),
      };
      const json = (document: unknown): string =>
        `${JSON.stringify(document, null, 2)}\n`;
      outputFile(
        `vscode-icons/${ICON_THEME_FILES.file}`,
        json(buildFileIconTheme(manifest, colors)),
      );
      outputFile(
        `vscode-icons/${ICON_THEME_FILES.product}`,
        json(buildProductIconTheme(manifest)),
      );
      outputFile(`vscode-icons/${manifest.font.file}`, font);
    },
  };
}
