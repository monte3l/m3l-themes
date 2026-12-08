import { afterEach, describe, expect, expectTypeOf, it } from "vitest";
import { SYNTAX_ROLES } from "../bin/lib/contrast.mjs";
import type { Palette } from "../src/vscode/palette.js";
import {
  SEMANTIC_TOKEN_ROLES,
  SYNTAX_ROLE_NAMES,
  SYNTAX_ROLE_TOKENS,
  type SyntaxRole,
  TEXTMATE_SCOPES,
  syntaxColors,
} from "../src/vscode/syntax.js";

/** The nine roles, in ADR 0001 table order, pinned by hand. */
const EXPECTED_ROLES = [
  "foreground",
  "punctuation",
  "comment",
  "keyword",
  "type",
  "function",
  "string",
  "constant",
  "invalid",
] as const;

/** The ADR 0001 "m3l-design token" column, pinned by hand. */
const EXPECTED_ROLE_TOKENS = {
  foreground: "color.text.primary",
  punctuation: "color.text.secondary",
  comment: "color.text.tertiary",
  keyword: "color.accent.text",
  type: { light: "color.wine.600", dark: "color.wine.300" },
  function: "color.status.info.text",
  string: "color.status.success.text",
  constant: "color.status.warning.text",
  invalid: "color.status.danger.text",
};

/** The ADR 0001 "TextMate scopes (examples)" column, pinned by hand. */
const ADR_EXAMPLE_SCOPES: Readonly<Record<SyntaxRole, readonly string[]>> = {
  foreground: ["source", "variable", "meta.property-name"],
  punctuation: ["punctuation", "keyword.operator"],
  comment: ["comment", "punctuation.definition.comment"],
  keyword: ["keyword", "storage", "storage.type", "entity.name.tag"],
  type: [
    "entity.name.type",
    "entity.name.class",
    "support.type",
    "support.class",
  ],
  function: [
    "entity.name.function",
    "support.function",
    "entity.other.attribute-name",
  ],
  string: ["string", "string.regexp", "markup.inline.raw"],
  constant: [
    "constant.numeric",
    "constant.language",
    "constant.character.escape",
    "support.constant",
  ],
  invalid: ["invalid", "invalid.deprecated"],
};

/** The ADR 0001 "Semantic token types" column, in row order, pinned by hand. */
const EXPECTED_SEMANTIC_TOKEN_ROLES: readonly (readonly [
  string,
  SyntaxRole,
])[] = [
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

/** One distinct colour per syntax token, plus one no role maps to. */
const PALETTE: Palette = {
  "color.text.primary": "#101010",
  "color.text.secondary": "#202020",
  "color.text.tertiary": "#303030",
  "color.accent.text": "#404040",
  "color.wine.600": "#505050",
  "color.wine.300": "#606060",
  "color.status.info.text": "#707070",
  "color.status.success.text": "#808080",
  "color.status.warning.text": "#909090",
  "color.status.danger.text": "#a0a0a0",
  "color.surface.default": "#b0b0b0",
};

/** The colour each role resolves to from {@link PALETTE}, per variant. */
const EXPECTED_COLORS = {
  light: {
    foreground: "#101010",
    punctuation: "#202020",
    comment: "#303030",
    keyword: "#404040",
    type: "#505050",
    function: "#707070",
    string: "#808080",
    constant: "#909090",
    invalid: "#a0a0a0",
  },
  dark: {
    foreground: "#101010",
    punctuation: "#202020",
    comment: "#303030",
    keyword: "#404040",
    type: "#606060",
    function: "#707070",
    string: "#808080",
    constant: "#909090",
    invalid: "#a0a0a0",
  },
} as const;

describe("SYNTAX_ROLE_NAMES", () => {
  it("lists the nine ADR 0001 roles in table order", () => {
    expect(SYNTAX_ROLE_NAMES).toEqual(EXPECTED_ROLES);
  });

  it("types SyntaxRole as the union of the nine roles", () => {
    expectTypeOf<SyntaxRole>().toEqualTypeOf<(typeof EXPECTED_ROLES)[number]>();
  });
});

describe("SYNTAX_ROLE_TOKENS", () => {
  it("is exactly the ADR 0001 token table", () => {
    expect(SYNTAX_ROLE_TOKENS).toEqual(EXPECTED_ROLE_TOKENS);
    expect(Object.keys(SYNTAX_ROLE_TOKENS)).toEqual(EXPECTED_ROLES);
  });

  it("matches the contrast gate's SYNTAX_ROLES, so the two cannot drift", () => {
    expect(SYNTAX_ROLE_TOKENS).toEqual(SYNTAX_ROLES);
  });
});

describe("TEXTMATE_SCOPES", () => {
  it("has exactly the nine roles as keys, in order", () => {
    expect(Object.keys(TEXTMATE_SCOPES)).toEqual(EXPECTED_ROLES);
  });

  it("lists no scope under more than one role, nor twice under one", () => {
    const all = Object.values(TEXTMATE_SCOPES).flat();

    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all).size).toBe(all.length);
  });

  it("leaves meta.function-call unmapped, so call arguments keep their own colour", () => {
    expect(Object.values(TEXTMATE_SCOPES).flat()).not.toContain(
      "meta.function-call",
    );
  });

  it.each(EXPECTED_ROLES)(
    "puts every ADR 0001 example scope of %s under that role",
    (role) => {
      const examples = ADR_EXAMPLE_SCOPES[role];

      expect(examples.length).toBeGreaterThan(0);
      expect(TEXTMATE_SCOPES[role]).toEqual(
        expect.arrayContaining([...examples]),
      );
    },
  );
});

describe("SEMANTIC_TOKEN_ROLES", () => {
  it("is exactly the ADR 0001 semantic token types, in row order", () => {
    expect(Object.entries(SEMANTIC_TOKEN_ROLES)).toEqual(
      EXPECTED_SEMANTIC_TOKEN_ROLES,
    );
  });

  it("gives invalid no semantic token type", () => {
    expect(Object.values(SEMANTIC_TOKEN_ROLES)).not.toContain("invalid");
  });
});

describe("syntaxColors", () => {
  afterEach(() => {
    Reflect.deleteProperty(Object.prototype, "color.status.danger.text");
  });

  it.each(["light", "dark"] as const)(
    "resolves every role for the %s variant from the palette",
    (variant) => {
      const colors = syntaxColors(PALETTE, variant);

      expect(colors).toEqual(EXPECTED_COLORS[variant]);
      expect(Object.keys(colors)).toEqual(EXPECTED_ROLES);
    },
  );

  it("uses color.wine.600 for type in light and color.wine.300 in dark", () => {
    expect(syntaxColors(PALETTE, "light").type).toBe("#505050");
    expect(syntaxColors(PALETTE, "dark").type).toBe("#606060");
  });

  it("throws an Error naming the role and the token when a token is missing", () => {
    const { "color.status.info.text": _dropped, ...palette } = PALETTE;

    expect(() => syntaxColors(palette, "light")).toThrow(Error);
    expect(() => syntaxColors(palette, "light")).toThrow(
      /function[\s\S]*color\.status\.info\.text|color\.status\.info\.text[\s\S]*function/,
    );
  });

  it("throws for the variant-specific type token only in its own variant", () => {
    const { "color.wine.300": _dropped, ...palette } = PALETTE;

    expect(syntaxColors(palette, "light").type).toBe("#505050");
    expect(() => syntaxColors(palette, "dark")).toThrow(
      /type[\s\S]*color\.wine\.300|color\.wine\.300[\s\S]*type/,
    );
  });

  it("ignores a token inherited through the prototype", () => {
    const { "color.status.danger.text": _dropped, ...palette } = PALETTE;
    Object.defineProperty(Object.prototype, "color.status.danger.text", {
      value: "#ff0000",
      configurable: true,
      enumerable: false,
    });

    expect(() => syntaxColors(palette, "dark")).toThrow(
      /invalid[\s\S]*color\.status\.danger\.text|color\.status\.danger\.text[\s\S]*invalid/,
    );
  });

  it("is typed as a colour per role", () => {
    expectTypeOf(syntaxColors).returns.toEqualTypeOf<
      Readonly<Record<SyntaxRole, string>>
    >();
  });
});
