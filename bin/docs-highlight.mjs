/**
 * The docs site's code highlighter (tracker: M3L-214). `docs.config.mjs`
 * names this file in `highlight`, and the m3l-design docs kit calls it once
 * per build, then once per fenced code block. The kit's contract is in
 * `design/source/docs-kit/README.md`, under "Code highlighting".
 *
 * It paints the code with this repository's own VS Code themes, the files
 * `pnpm build` writes to `dist/themes/vscode/`, through shiki. That is the
 * same JSON the npm package ships, so the site shows exactly what a shiki
 * user gets, and it does not wait for a publish. `pnpm build` must run
 * first: a missing theme file stops the build with a message that says so.
 *
 * A fence whose language is not in `LANGS` stays plain text.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createHighlighter } from "shiki";

/** The fence languages the site's pages use. Add one here when a page needs it. */
const LANGS = ["sh", "json", "js", "ts", "ini"];

const THEMES = { light: "m3l-light", dark: "m3l-dark" };

/**
 * @param {string} root the repository root
 * @param {"light" | "dark"} variant
 */
function readTheme(root, variant) {
  const file = path.join(root, "dist/themes/vscode", `${THEMES[variant]}.json`);
  if (!existsSync(file)) {
    throw new Error(
      `${path.relative(root, file)} is missing: run pnpm build before the docs build`,
    );
  }
  return { ...JSON.parse(readFileSync(file, "utf8")), name: THEMES[variant] };
}

/**
 * @param {{ root: string }} options
 * @returns {Promise<(code: string, lang: string) => Array<Array<{ text: string, light: string | null, dark: string | null }>> | undefined>}
 */
export default async function highlighter({ root }) {
  const shiki = await createHighlighter({
    themes: [readTheme(root, "light"), readTheme(root, "dark")],
    langs: LANGS,
  });
  const loaded = new Set(shiki.getLoadedLanguages());
  return (code, lang) => {
    if (!loaded.has(lang)) return undefined;
    return shiki
      .codeToTokensWithThemes(code, { lang, themes: THEMES })
      .map((line) =>
        line.map((token) => ({
          text: token.content,
          light: token.variants.light?.color ?? null,
          dark: token.variants.dark?.color ?? null,
        })),
      );
  };
}
