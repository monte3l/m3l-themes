import { readFile } from "node:fs/promises";
import { type Resolver, defineConfig, parse } from "@terrazzo/parser";
import { createHighlighter } from "shiki";
import { beforeAll, describe, expect, it } from "vitest";
import { paletteFromTokens } from "../src/vscode/palette.js";
import {
  THEME_VARIANTS,
  type ThemeVariant,
  buildVscodeTheme,
} from "../src/vscode/theme.js";

// The npm package ships the VS Code theme JSON for use as a shiki theme, with
// no second colour mapping. This proves shiki paints the nine ADR 0001 roles
// that a TextMate grammar can produce in the colours the decision names.
// Expected colours come from design/tokens.css, read independently of src/.
// `invalid` is skipped: a grammar emits it only for malformed input, and which
// input does so differs between grammars and shiki versions, so a sample
// cannot reliably produce it.

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);
const tokensCss = new URL("design/tokens.css", repoRoot);

const CSS_BLOCK_OPENERS: Readonly<Record<ThemeVariant, string>> = {
  light: ':root, [data-theme="light"] {',
  dark: '[data-theme="dark"] {',
};

type Role =
  | "foreground"
  | "punctuation"
  | "comment"
  | "keyword"
  | "type"
  | "function"
  | "string"
  | "constant";

/** Each role's ADR 0001 token id, per variant, pinned by hand. */
const ROLE_TOKEN_IDS: Readonly<
  Record<ThemeVariant, Readonly<Record<Role, string>>>
> = {
  light: {
    foreground: "color.text.primary",
    punctuation: "color.text.secondary",
    comment: "color.text.tertiary",
    keyword: "color.accent.text",
    type: "color.wine.600",
    function: "color.status.info.text",
    string: "color.status.success.text",
    constant: "color.status.warning.text",
  },
  dark: {
    foreground: "color.text.primary",
    punctuation: "color.text.secondary",
    comment: "color.text.tertiary",
    keyword: "color.accent.text",
    type: "color.wine.300",
    function: "color.status.info.text",
    string: "color.status.success.text",
    constant: "color.status.warning.text",
  },
};

/** The sample lines, and the token on each that stands for a role. */
const SAMPLE = [
  "// note",
  "interface Shape {}",
  "const total = 42;",
  'const label = "hi";',
  "function area(): void {}",
].join("\n");

const PROBES: readonly { role: Role; text: string }[] = [
  { role: "comment", text: "// note" },
  { role: "keyword", text: "interface" },
  { role: "type", text: "Shape" },
  { role: "foreground", text: "total" },
  { role: "punctuation", text: "=" },
  { role: "constant", text: "42" },
  { role: "string", text: '"hi"' },
  { role: "function", text: "area" },
];

let resolver: Resolver;
let css: string;

beforeAll(async () => {
  const config = defineConfig(
    { tokens: [resolverFile.href] },
    { cwd: repoRoot },
  );
  const result = await parse(
    [{ filename: resolverFile, src: await readFile(resolverFile, "utf8") }],
    { config },
  );
  resolver = result.resolver;
  css = await readFile(tokensCss, "utf8");
});

function cssBlock(opener: string): ReadonlyMap<string, string> {
  const start = css.split("\n").findIndex((line) => line === opener);
  if (start === -1) throw new Error(`no line ${opener} in design/tokens.css`);
  const lines = css.split("\n").slice(start + 1);
  const end = lines.findIndex((line) => line.startsWith("}"));
  const vars = new Map<string, string>();
  for (const line of lines.slice(0, end)) {
    const match = /^\s*(--[\w-]+):\s*([^;]+);/.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) {
      vars.set(match[1], match[2].trim());
    }
  }
  return vars;
}

/** The six-digit lowercase hex of a theme colour, dropping any alpha suffix. */
function rgb(value: string | undefined): string {
  return (value ?? "").toLowerCase().slice(0, 7);
}

describe.each(THEME_VARIANTS)(
  "shiki rendering the %s VS Code theme",
  (variant) => {
    it("paints each ADR 0001 role in the colour design/tokens.css gives it", async () => {
      const theme = buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: variant })),
        variant,
      );
      const highlighter = await createHighlighter({
        themes: [{ ...theme, name: `m3l-${variant}` }],
        langs: ["typescript"],
      });
      const { tokens } = highlighter.codeToTokens(SAMPLE, {
        lang: "typescript",
        theme: `m3l-${variant}`,
      });
      const flat = tokens.flat();
      const vars = cssBlock(CSS_BLOCK_OPENERS[variant]);

      for (const { role, text } of PROBES) {
        const variable = `--${ROLE_TOKEN_IDS[variant][role].replaceAll(".", "-")}`;
        const declared = vars.get(variable);
        expect(declared, `${variable} in the ${variant} block`).toBeDefined();
        const token = flat.find(
          (candidate) => candidate.content.trim() === text,
        );
        expect(token, `token ${text}`).toBeDefined();
        expect(rgb(token?.color), `${role} (${text})`).toBe(rgb(declared));
      }
    });

    it("reports the theme's editor background and foreground", async () => {
      const theme = buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: variant })),
        variant,
      );
      const highlighter = await createHighlighter({
        themes: [{ ...theme, name: `m3l-${variant}` }],
        langs: ["typescript"],
      });
      const result = highlighter.codeToTokens("const a = 1;", {
        lang: "typescript",
        theme: `m3l-${variant}`,
      });
      expect(rgb(result.bg)).toBe(rgb(theme.colors["editor.background"]));
      expect(rgb(result.fg)).toBe(rgb(theme.colors["editor.foreground"]));
    });
  },
);
