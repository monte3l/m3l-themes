import { describe, expect, expectTypeOf, it } from "vitest";
import type { Palette } from "../src/vscode/palette.js";
import { WORKBENCH_COLORS } from "../src/vscode/workbench-colors.js";
import { allReachableTokens } from "./helpers/workbench-tokens.js";
import {
  THEME_VARIANTS,
  type ThemeVariant,
  type TokenColor,
  type VscodeColorTheme,
  buildVscodeTheme,
  themeFileName,
  themeName,
} from "../src/vscode/theme.js";

/** Every token the table can read, each mapped to a distinct opaque colour. */
const GENERATED: Palette = Object.fromEntries(
  allReachableTokens().map((id, index) => [
    id,
    `#${(index + 1).toString(16).padStart(6, "0")}`,
  ]),
);

/** Generated colours, with the syntax-role tokens pinned to the hexes in {@link ROLE_COLORS}. */
const PALETTE: Palette = {
  ...GENERATED,
  "color.text.primary": "#111111",
  "color.text.secondary": "#666666",
  "color.text.tertiary": "#777777",
  "color.accent.text": "#888888",
  "color.wine.600": "#999999",
  "color.wine.300": "#aaaaaa",
  "color.status.info.text": "#bbbbbb",
  "color.status.success.text": "#cccccc",
  "color.status.warning.text": "#dddddd",
  "color.status.danger.text": "#eeeeee",
};

/** The full TextMate scope list per role, pinned by hand from the M3L-216 contract. */
const EXPECTED_SCOPES: readonly (readonly [string, readonly string[]])[] = [
  [
    "foreground",
    [
      "source",
      "variable",
      "variable.other",
      "variable.parameter",
      "meta.property-name",
      "support.type.property-name",
      "support.variable",
      "meta.embedded",
    ],
  ],
  [
    "punctuation",
    [
      "punctuation",
      "punctuation.separator",
      "punctuation.terminator",
      "punctuation.accessor",
      "punctuation.definition.tag",
      "meta.brace",
      "keyword.operator",
    ],
  ],
  ["comment", ["comment", "punctuation.definition.comment"]],
  [
    "keyword",
    [
      "keyword",
      "keyword.control",
      "keyword.operator.new",
      "keyword.operator.expression",
      "keyword.operator.word",
      "storage",
      "storage.type",
      "storage.modifier",
      "entity.name.tag",
      "variable.language",
      "markup.heading",
    ],
  ],
  [
    "type",
    [
      "entity.name.type",
      "entity.name.class",
      "entity.name.namespace",
      "entity.other.inherited-class",
      "support.type",
      "support.class",
    ],
  ],
  [
    "function",
    ["entity.name.function", "support.function", "entity.other.attribute-name"],
  ],
  [
    "string",
    [
      "string",
      "string.regexp",
      "markup.inline.raw",
      "punctuation.definition.string",
    ],
  ],
  [
    "constant",
    [
      "constant",
      "constant.numeric",
      "constant.language",
      "constant.character",
      "constant.character.escape",
      "support.constant",
      "variable.other.enummember",
    ],
  ],
  ["invalid", ["invalid", "invalid.deprecated", "invalid.illegal"]],
];

/** The ADR 0001 semantic token types and their roles, in row order. */
const EXPECTED_SEMANTIC_ROLES: readonly (readonly [string, string])[] = [
  ["variable", "foreground"],
  ["parameter", "foreground"],
  ["property", "foreground"],
  ["operator", "punctuation"],
  ["comment", "comment"],
  ["keyword", "keyword"],
  ["modifier", "keyword"],
  ["type", "type"],
  ["class", "type"],
  ["interface", "type"],
  ["enum", "type"],
  ["struct", "type"],
  ["typeParameter", "type"],
  ["namespace", "type"],
  ["function", "function"],
  ["method", "function"],
  ["decorator", "function"],
  ["string", "string"],
  ["regexp", "string"],
  ["number", "constant"],
  ["enumMember", "constant"],
  ["macro", "constant"],
];

/** Each role's colour from {@link PALETTE}, per variant. */
const ROLE_COLORS: Readonly<
  Record<ThemeVariant, Readonly<Record<string, string>>>
> = {
  light: {
    foreground: "#111111",
    punctuation: "#666666",
    comment: "#777777",
    keyword: "#888888",
    type: "#999999",
    function: "#bbbbbb",
    string: "#cccccc",
    constant: "#dddddd",
    invalid: "#eeeeee",
  },
  dark: {
    foreground: "#111111",
    punctuation: "#666666",
    comment: "#777777",
    keyword: "#888888",
    type: "#aaaaaa",
    function: "#bbbbbb",
    string: "#cccccc",
    constant: "#dddddd",
    invalid: "#eeeeee",
  },
};

/** The tokenColors rules expected for `variant` from {@link PALETTE}. */
function expectedTokenColors(variant: ThemeVariant): TokenColor[] {
  return EXPECTED_SCOPES.map(([role, scope]) => ({
    name: role,
    scope: [...scope],
    settings: { foreground: ROLE_COLORS[variant][role] ?? "" },
  }));
}

/** The semanticTokenColors expected for `variant` from {@link PALETTE}. */
function expectedSemanticTokenColors(
  variant: ThemeVariant,
): Record<string, string> {
  return Object.fromEntries(
    EXPECTED_SEMANTIC_ROLES.map(([tokenType, role]) => [
      tokenType,
      ROLE_COLORS[variant][role] ?? "",
    ]),
  );
}

describe("THEME_VARIANTS", () => {
  it("lists light then dark", () => {
    expect(THEME_VARIANTS).toEqual(["light", "dark"]);
  });

  it("types ThemeVariant as the union of the variants", () => {
    expectTypeOf<ThemeVariant>().toEqualTypeOf<"light" | "dark">();
    expectTypeOf(THEME_VARIANTS).toEqualTypeOf<readonly ["light", "dark"]>();
  });
});

describe("themeName and themeFileName", () => {
  it.each([
    ["light", "M3L Light", "m3l-light.json"],
    ["dark", "M3L Dark", "m3l-dark.json"],
  ] as const)("names the %s variant %j in %j", (variant, name, fileName) => {
    expect(themeName(variant)).toBe(name);
    expect(themeFileName(variant)).toBe(fileName);
  });
});

describe("themeName with an unknown variant", () => {
  it("throws an Error naming the variant", () => {
    expect(() => themeName("sepia" as ThemeVariant)).toThrow(
      /unhandled theme variant sepia/,
    );
  });
});

describe("buildVscodeTheme", () => {
  it.each(["light", "dark"] as const)(
    "builds the %s theme document with every workbench key",
    (variant) => {
      const theme = buildVscodeTheme(PALETTE, variant);

      expect(theme.$schema).toBe("vscode://schemas/color-theme");
      expect(theme.name).toBe(variant === "light" ? "M3L Light" : "M3L Dark");
      expect(theme.type).toBe(variant);
      expect(theme.semanticHighlighting).toBe(true);
      expect(Object.keys(theme.colors)).toEqual(Object.keys(WORKBENCH_COLORS));
      expect(theme.colors["editor.background"]).toMatch(/^#[0-9a-f]{6}/);
      expect(theme.tokenColors).toEqual(expectedTokenColors(variant));
      expect(theme.semanticTokenColors).toEqual(
        expectedSemanticTokenColors(variant),
      );
    },
  );

  it.each(["light", "dark"] as const)(
    "emits the %s document's properties in contract order",
    (variant) => {
      const theme = buildVscodeTheme(PALETTE, variant);

      expect(Object.keys(theme)).toEqual([
        "$schema",
        "name",
        "type",
        "semanticHighlighting",
        "colors",
        "tokenColors",
        "semanticTokenColors",
      ]);
      expect(Object.keys(theme.semanticTokenColors)).toEqual(
        EXPECTED_SEMANTIC_ROLES.map(([tokenType]) => tokenType),
      );
    },
  );

  it.each(["light", "dark"] as const)(
    "sets no font style and only the nine role colours in the %s theme",
    (variant) => {
      const theme = buildVscodeTheme(PALETTE, variant);
      const roleColors = Object.values(ROLE_COLORS[variant]);

      expect(theme.tokenColors).toHaveLength(9);
      for (const rule of theme.tokenColors) {
        expect(Object.hasOwn(rule.settings, "fontStyle"), rule.name).toBe(
          false,
        );
        expect(roleColors, rule.name).toContain(rule.settings.foreground);
      }
      const semanticValues = Object.values(theme.semanticTokenColors);
      expect(semanticValues).toHaveLength(EXPECTED_SEMANTIC_ROLES.length);
      for (const color of semanticValues) {
        expect(roleColors).toContain(color);
      }
    },
  );

  // Every syntax token is also read by a workbench key, which is validated
  // first, so the error names that key rather than the syntax role.
  it("throws an Error naming the token when a syntax token is missing", () => {
    const { "color.status.warning.text": _dropped, ...palette } = PALETTE;

    expect(() => buildVscodeTheme(palette, "dark")).toThrow(Error);
    expect(() => buildVscodeTheme(palette, "dark")).toThrow(
      /color\.status\.warning\.text/,
    );
  });

  it("emits the colour keys in WORKBENCH_COLORS order", () => {
    const theme = buildVscodeTheme(PALETTE, "dark");

    expect(Object.keys(theme.colors)).toEqual(Object.keys(WORKBENCH_COLORS));
  });

  it("carries a palette alpha colour through unchanged", () => {
    const theme = buildVscodeTheme(
      { ...PALETTE, "color.surface.default": "#120e10cc" },
      "dark",
    );

    expect(theme.colors["editor.background"]).toBe("#120e10cc");
  });

  it("throws an Error naming the VS Code key and the token when a token is missing", () => {
    const { "color.focus.ring": _dropped, ...palette } = PALETTE;

    expect(() => buildVscodeTheme(palette, "light")).toThrow(Error);
    expect(() => buildVscodeTheme(palette, "light")).toThrow(
      /focusBorder[\s\S]*color\.focus\.ring|color\.focus\.ring[\s\S]*focusBorder/,
    );
  });

  it("is typed as a VS Code colour theme", () => {
    expectTypeOf(buildVscodeTheme).returns.toEqualTypeOf<VscodeColorTheme>();
    expectTypeOf<
      VscodeColorTheme["$schema"]
    >().toEqualTypeOf<"vscode://schemas/color-theme">();
    expectTypeOf<VscodeColorTheme["type"]>().toEqualTypeOf<ThemeVariant>();
    expectTypeOf<VscodeColorTheme["tokenColors"]>().toEqualTypeOf<
      TokenColor[]
    >();
    expectTypeOf<TokenColor["scope"]>().toEqualTypeOf<string | string[]>();
    expectTypeOf<
      VscodeColorTheme["semanticHighlighting"]
    >().toEqualTypeOf<true>();
    expectTypeOf<VscodeColorTheme["semanticTokenColors"]>().toEqualTypeOf<
      Record<string, string>
    >();
  });
});
