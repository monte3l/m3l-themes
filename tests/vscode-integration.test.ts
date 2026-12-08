import { readFile } from "node:fs/promises";
import path from "node:path";
import { type Resolver, defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it } from "vitest";
import { paletteFromTokens } from "../src/vscode/palette.js";
import {
  THEME_VARIANTS,
  type ThemeVariant,
  WORKBENCH_COLORS,
  buildVscodeTheme,
  themeFileName,
  themeName,
} from "../src/vscode/theme.js";
import {
  SEMANTIC_TOKEN_ROLES,
  type SyntaxRole,
  syntaxColors,
} from "../src/vscode/syntax.js";

// Reads the vendored m3l-design copy (design/) and vscode/extension.json
// read-only; nothing is written. The expected colours come from
// design/tokens.css, which m3l-design generates independently of this
// repository's code, so the two sides of each check have separate sources.

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);
const tokensCss = new URL("design/tokens.css", repoRoot);
const extensionManifest = new URL("vscode/extension.json", repoRoot);

/** The selector line that opens each theme's block in design/tokens.css. */
const CSS_BLOCK_OPENERS: Readonly<Record<ThemeVariant, string>> = {
  light: ':root, [data-theme="light"] {',
  dark: '[data-theme="dark"] {',
};

/** Each syntax role's ADR 0001 token id, per variant, pinned by hand. */
const SYNTAX_TOKEN_IDS: Readonly<
  Record<ThemeVariant, Readonly<Record<SyntaxRole, string>>>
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
    invalid: "color.status.danger.text",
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
    invalid: "color.status.danger.text",
  },
};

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

/** The custom properties declared directly in the block opened by `opener`. */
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

/** A CSS colour (`#rrggbb` or `rgba(r, g, b, a)`) as lowercase `#rrggbb[aa]`. */
function cssColorToHex(value: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(value);
  if (rgba === null) throw new Error(`unrecognised CSS colour ${value}`);
  const [r, g, b, a] = rgba.slice(1).map(Number);
  const byte = (n: number): string => n.toString(16).padStart(2, "0");
  const alpha = a === undefined || a >= 1 ? "" : byte(Math.round(a * 255));
  return `#${[r, g, b].map((n) => byte(n ?? 0)).join("")}${alpha}`;
}

/** design/tokens.css names token `color.surface.default` `--color-surface-default`. */
function cssVariable(tokenId: string): string {
  return `--${tokenId.replaceAll(".", "-")}`;
}

describe.each(THEME_VARIANTS)(
  "the %s theme built from the vendored tokens",
  (variant) => {
    it("matches design/tokens.css for every workbench colour", () => {
      const theme = buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: variant })),
        variant,
      );
      const vars = cssBlock(CSS_BLOCK_OPENERS[variant]);

      const mappings = Object.entries(WORKBENCH_COLORS);
      expect(mappings.length).toBeGreaterThan(0);
      for (const [key, tokenId] of mappings) {
        const declared = vars.get(cssVariable(tokenId));
        expect(
          declared,
          `${cssVariable(tokenId)} in the ${variant} block`,
        ).toBeDefined();
        expect(theme.colors[key], `${key} (${tokenId})`).toBe(
          cssColorToHex(declared ?? ""),
        );
      }
    });

    it("colours every syntax role, scope rule and semantic token from design/tokens.css", () => {
      const palette = paletteFromTokens(resolver.apply({ theme: variant }));
      const theme = buildVscodeTheme(palette, variant);
      const vars = cssBlock(CSS_BLOCK_OPENERS[variant]);
      const expected = new Map<string, string>();
      for (const [role, tokenId] of Object.entries(SYNTAX_TOKEN_IDS[variant])) {
        const declared = vars.get(cssVariable(tokenId));
        expect(
          declared,
          `${cssVariable(tokenId)} in the ${variant} block`,
        ).toBeDefined();
        expected.set(role, cssColorToHex(declared ?? ""));
      }

      expect(Object.fromEntries(expected)).toEqual(
        syntaxColors(palette, variant),
      );
      expect(theme.tokenColors).toHaveLength(9);
      for (const rule of theme.tokenColors) {
        expect([...expected.keys()], "rule name is a role").toContain(
          rule.name,
        );
        expect(rule.settings.foreground, `${rule.name ?? ""} rule`).toBe(
          expected.get(rule.name ?? ""),
        );
      }
      const semantic = Object.entries(SEMANTIC_TOKEN_ROLES);
      expect(Object.keys(theme.semanticTokenColors)).toEqual(
        semantic.map(([tokenType]) => tokenType),
      );
      for (const [tokenType, role] of semantic) {
        expect(theme.semanticTokenColors[tokenType], tokenType).toBe(
          expected.get(role),
        );
      }
    });
  },
);

describe("vscode/extension.json", () => {
  it("contributes one theme per variant, named and filed as the generator writes it", async () => {
    const manifest = JSON.parse(await readFile(extensionManifest, "utf8")) as {
      contributes: { themes: { label: string; path: string }[] };
    };

    expect(
      manifest.contributes.themes.map((theme) => ({
        label: theme.label,
        file: path.posix.basename(theme.path),
      })),
    ).toEqual(
      THEME_VARIANTS.map((variant) => ({
        label: themeName(variant),
        file: themeFileName(variant),
      })),
    );
  });
});
