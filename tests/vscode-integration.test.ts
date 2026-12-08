import { readFile } from "node:fs/promises";
import path from "node:path";
import { type Resolver, defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it } from "vitest";
import { checkWorkbenchContrast } from "../bin/lib/workbench-contrast.mjs";
import { paletteFromTokens } from "../src/vscode/palette.js";
import {
  SYNTAX_HIGHLIGHT_PAIRS,
  TEXT_PAIRS,
  WORKBENCH_COLORS,
  type TokenSource,
  type WorkbenchColor,
} from "../src/vscode/workbench-colors.js";
import { allReachableTokens } from "./helpers/workbench-tokens.js";
import {
  THEME_VARIANTS,
  type ThemeVariant,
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

/** The token a plain-token entry reads in `variant`, or undefined for a mix or alpha entry. */
function plainToken(
  entry: WorkbenchColor,
  variant: ThemeVariant,
): string | undefined {
  if (typeof entry === "string") return entry;
  if (entry.alpha !== undefined) return undefined;
  const pick = (source: TokenSource): string | undefined => {
    if (typeof source === "string") return source;
    if ("mix" in source) return undefined;
    return pick(source[variant]);
  };
  return pick(entry.token);
}

/** Hand-pinned from the decision 0004 Hex columns. */
const ANSI: Readonly<Record<ThemeVariant, Record<string, string>>> = {
  light: {
    "terminal.ansiBlack": "#1a1617",
    "terminal.ansiRed": "#963730",
    "terminal.ansiGreen": "#086d31",
    "terminal.ansiYellow": "#7d4f0a",
    "terminal.ansiBlue": "#065da0",
    "terminal.ansiMagenta": "#692746",
    "terminal.ansiCyan": "#00686e",
    "terminal.ansiWhite": "#cdc5c8",
    "terminal.ansiBrightBlack": "#6f6669",
    "terminal.ansiBrightRed": "#782a25",
    "terminal.ansiBrightGreen": "#005725",
    "terminal.ansiBrightYellow": "#643e07",
    "terminal.ansiBrightBlue": "#054980",
    "terminal.ansiBrightMagenta": "#4f1a33",
    "terminal.ansiBrightCyan": "#005357",
    "terminal.ansiBrightWhite": "#ece6e8",
  },
  dark: {
    "terminal.ansiBlack": "#3d3638",
    "terminal.ansiRed": "#fda297",
    "terminal.ansiGreen": "#89d298",
    "terminal.ansiYellow": "#ebb16c",
    "terminal.ansiBlue": "#8ac3fe",
    "terminal.ansiMagenta": "#d1789e",
    "terminal.ansiCyan": "#88cccd",
    "terminal.ansiWhite": "#cdc5c8",
    "terminal.ansiBrightBlack": "#aba2a5",
    "terminal.ansiBrightRed": "#ffc1b9",
    "terminal.ansiBrightGreen": "#aee2b7",
    "terminal.ansiBrightYellow": "#f5ca9a",
    "terminal.ansiBrightBlue": "#b1d7ff",
    "terminal.ansiBrightMagenta": "#e799b9",
    "terminal.ansiBrightCyan": "#afdddc",
    "terminal.ansiBrightWhite": "#faf5f7",
  },
};

/** Hand-pinned from the independent reference implementation. */
const PINNED: Readonly<Record<ThemeVariant, Record<string, string>>> = {
  light: {
    "editor.selectionBackground": "#6927461c",
    contrastBorder: "#e3dcde00",
    "widget.shadow": "#120e107a",
    "editor.background": "#fefcfd",
  },
  dark: {
    "editor.selectionBackground": "#d1789e38",
    contrastBorder: "#3d363800",
    "widget.shadow": "#000000a3",
    "editor.background": "#120e10",
  },
};

describe.each(THEME_VARIANTS)(
  "the %s theme built from the vendored tokens",
  (variant) => {
    const build = () =>
      buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: variant })),
        variant,
      );

    it("matches design/tokens.css for every plain-token workbench colour", () => {
      const theme = build();
      const vars = cssBlock(CSS_BLOCK_OPENERS[variant]);

      let checked = 0;
      for (const [key, entry] of Object.entries(WORKBENCH_COLORS)) {
        const tokenId = plainToken(entry, variant);
        if (tokenId === undefined) continue;
        const declared = vars.get(cssVariable(tokenId));
        expect(
          declared,
          `${cssVariable(tokenId)} in the ${variant} block`,
        ).toBeDefined();
        expect(theme.colors[key], `${key} (${tokenId})`).toBe(
          cssColorToHex(declared ?? ""),
        );
        checked += 1;
      }
      expect(checked).toBeGreaterThan(100);
    });

    it("has exactly the workbench keys, each a lowercase hex colour", () => {
      const { colors } = build();
      expect(Object.keys(colors)).toEqual(Object.keys(WORKBENCH_COLORS));
      for (const [key, value] of Object.entries(colors)) {
        expect(value, key).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
      }
    });

    it("paints every terminal.ansi slot as decision 0004 tabulates it", () => {
      const { colors } = build();
      const actual = Object.fromEntries(
        Object.entries(colors).filter(([key]) =>
          key.startsWith("terminal.ansi"),
        ),
      );
      expect(actual).toEqual(ANSI[variant]);
    });

    it("paints the hand-pinned reference values", () => {
      const { colors } = build();
      for (const [key, expected] of Object.entries(PINNED[variant])) {
        expect(colors[key], key).toBe(expected);
      }
    });

    it("finds every reachable token in the resolved palette", () => {
      const palette = paletteFromTokens(resolver.apply({ theme: variant }));
      const missing = allReachableTokens().filter(
        (id) => !Object.hasOwn(palette, id),
      );
      expect(missing).toEqual([]);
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

describe("the workbench text gate", () => {
  it("passes every pair on the vendored tokens, 820 checks in all", () => {
    const [light, dark] = THEME_VARIANTS.map(
      (variant) =>
        buildVscodeTheme(
          paletteFromTokens(resolver.apply({ theme: variant })),
          variant,
        ).colors,
    );
    const results = checkWorkbenchContrast(
      { light: light ?? {}, dark: dark ?? {} },
      TEXT_PAIRS,
    );
    expect(results).toHaveLength(820);
    expect(results.filter((result) => !result.pass)).toEqual([]);
  });
});

describe("the syntax highlight gate (decision 0007)", () => {
  it("passes every syntax role on every highlight, in both themes", () => {
    const [light, dark] = THEME_VARIANTS.map((variant) => {
      const theme = buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: variant })),
        variant,
      );
      const syntax = Object.fromEntries(
        theme.tokenColors.flatMap((rule) =>
          rule.name !== undefined && rule.settings.foreground !== undefined
            ? [[`syntax.${rule.name}`, rule.settings.foreground]]
            : [],
        ),
      );
      return { ...theme.colors, ...syntax };
    });
    const results = checkWorkbenchContrast(
      { light: light ?? {}, dark: dark ?? {} },
      SYNTAX_HIGHLIGHT_PAIRS,
    );
    expect(results).toHaveLength(SYNTAX_HIGHLIGHT_PAIRS.length * 2);
    expect(results.filter((result) => !result.pass)).toEqual([]);
  });
});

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
