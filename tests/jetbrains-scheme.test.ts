import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import type { BuildHookOptions } from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, expectTypeOf, it } from "vitest";
import { TEXT_FLOOR, contrastRatio } from "../bin/lib/contrast.mjs";
import { parseIcls } from "../bin/lib/jetbrains-scheme.mjs";
import { renderItermColors } from "../src/iterm2/preset.js";
import { jetbrainsSchemePlugin } from "../src/jetbrains/plugin.js";
import {
  JETBRAINS_ATTRIBUTES,
  JETBRAINS_COLORS,
  JETBRAINS_PARENT_SCHEMES,
  JETBRAINS_TEXT_PAIRS,
  buildJetbrainsScheme,
  jetbrainsSchemeFileName,
  jetbrainsSchemeName,
  renderIcls,
  type JetbrainsAttribute,
  type JetbrainsScheme,
  type JetbrainsTextPair,
} from "../src/jetbrains/scheme.js";
import { paletteFromTokens } from "../src/vscode/palette.js";
import { SYNTAX_ROLE_NAMES } from "../src/vscode/syntax.js";
import {
  THEME_VARIANTS,
  buildVscodeTheme,
  type ThemeVariant,
  type VscodeColorTheme,
} from "../src/vscode/theme.js";
import { WORKBENCH_COLORS } from "../src/vscode/workbench-colors.js";

// Reads the vendored m3l-design copy (design/) and the committed schemes in
// jetbrains/ read-only; nothing is written outside per-test temp dirs.

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

const ANSI_SLOTS = [
  ["CONSOLE_BLACK_OUTPUT", "terminal.ansiBlack"],
  ["CONSOLE_RED_OUTPUT", "terminal.ansiRed"],
  ["CONSOLE_GREEN_OUTPUT", "terminal.ansiGreen"],
  ["CONSOLE_YELLOW_OUTPUT", "terminal.ansiYellow"],
  ["CONSOLE_BLUE_OUTPUT", "terminal.ansiBlue"],
  ["CONSOLE_MAGENTA_OUTPUT", "terminal.ansiMagenta"],
  ["CONSOLE_CYAN_OUTPUT", "terminal.ansiCyan"],
  ["CONSOLE_GRAY_OUTPUT", "terminal.ansiWhite"],
  ["CONSOLE_DARKGRAY_OUTPUT", "terminal.ansiBrightBlack"],
  ["CONSOLE_RED_BRIGHT_OUTPUT", "terminal.ansiBrightRed"],
  ["CONSOLE_GREEN_BRIGHT_OUTPUT", "terminal.ansiBrightGreen"],
  ["CONSOLE_YELLOW_BRIGHT_OUTPUT", "terminal.ansiBrightYellow"],
  ["CONSOLE_BLUE_BRIGHT_OUTPUT", "terminal.ansiBrightBlue"],
  ["CONSOLE_MAGENTA_BRIGHT_OUTPUT", "terminal.ansiBrightMagenta"],
  ["CONSOLE_CYAN_BRIGHT_OUTPUT", "terminal.ansiBrightCyan"],
  ["CONSOLE_WHITE_OUTPUT", "terminal.ansiBrightWhite"],
] as const;

/** Every workbench key a scheme source names. */
function workbenchKeysRead(): string[] {
  const keys = new Set<string>(Object.values(JETBRAINS_COLORS));
  for (const attribute of Object.values(JETBRAINS_ATTRIBUTES)) {
    for (const source of [
      attribute.foreground,
      attribute.background,
      attribute.effectColor,
    ]) {
      if (source !== undefined && "key" in source) keys.add(source.key);
    }
  }
  return [...keys];
}

/**
 * A synthetic VS Code theme with every key and role the scheme reads: opaque
 * mid-grey everywhere, a white editor background and a black terminal one.
 */
function syntheticTheme(
  overrides: Record<string, string> = {},
  options: { type?: ThemeVariant; omitRole?: string } = {},
): VscodeColorTheme {
  const colors: Record<string, string> = {};
  for (const key of workbenchKeysRead()) colors[key] = "#808080";
  colors["editor.background"] = "#ffffff";
  colors["terminal.background"] = "#000000";
  const type = options.type ?? "dark";
  return {
    $schema: "vscode://schemas/color-theme",
    name: "synthetic",
    type,
    semanticHighlighting: true,
    colors: { ...colors, ...overrides },
    tokenColors: SYNTAX_ROLE_NAMES.filter(
      (role) => role !== options.omitRole,
    ).map((role) => ({
      name: role,
      scope: [],
      settings: { foreground: "#404040" },
    })),
    semanticTokenColors: {},
  };
}

/** Drops a key, since a Record index cannot be deleted without a lint trip. */
function without(theme: VscodeColorTheme, key: string): VscodeColorTheme {
  const colors = { ...theme.colors };
  Reflect.deleteProperty(colors, key);
  return { ...theme, colors };
}

describe("tables", () => {
  it("reads only workbench keys and syntax roles", () => {
    for (const key of workbenchKeysRead()) {
      expect(Object.hasOwn(WORKBENCH_COLORS, key), key).toBe(true);
    }
    for (const [name, attribute] of Object.entries(JETBRAINS_ATTRIBUTES)) {
      for (const source of [
        attribute.foreground,
        attribute.background,
        attribute.effectColor,
      ]) {
        if (source !== undefined && "role" in source) {
          expect(SYNTAX_ROLE_NAMES, name).toContain(source.role);
        }
      }
    }
  });

  it("pins the colour keys", () => {
    expect(JETBRAINS_COLORS).toEqual({
      CARET_COLOR: "editorCursor.foreground",
      CARET_ROW_COLOR: "editor.lineHighlightBackground",
      CONSOLE_BACKGROUND_KEY: "terminal.background",
      GUTTER_BACKGROUND: "editorGutter.background",
      INDENT_GUIDE: "editorIndentGuide.background1",
      SELECTED_INDENT_GUIDE: "editorIndentGuide.activeBackground1",
      LINE_NUMBERS_COLOR: "editorLineNumber.foreground",
      LINE_NUMBER_ON_CARET_ROW_COLOR: "editorLineNumber.activeForeground",
      SELECTION_BACKGROUND: "editor.selectionBackground",
      SELECTION_BACKGROUND_INACTIVE: "editor.inactiveSelectionBackground",
      WHITESPACES: "editorWhitespace.foreground",
      RIGHT_MARGIN_COLOR: "editorRuler.foreground",
      ADDED_LINES_COLOR: "editorGutter.addedBackground",
      MODIFIED_LINES_COLOR: "editorGutter.modifiedBackground",
      DELETED_LINES_COLOR: "editorGutter.deletedBackground",
      DOCUMENTATION_COLOR: "editorHoverWidget.background",
      LOOKUP_COLOR: "editorSuggestWidget.background",
      NOTIFICATION_BACKGROUND: "notifications.background",
    });
    expect(Object.keys(JETBRAINS_COLORS)).toEqual([
      "CARET_COLOR",
      "CARET_ROW_COLOR",
      "CONSOLE_BACKGROUND_KEY",
      "GUTTER_BACKGROUND",
      "INDENT_GUIDE",
      "SELECTED_INDENT_GUIDE",
      "LINE_NUMBERS_COLOR",
      "LINE_NUMBER_ON_CARET_ROW_COLOR",
      "SELECTION_BACKGROUND",
      "SELECTION_BACKGROUND_INACTIVE",
      "WHITESPACES",
      "RIGHT_MARGIN_COLOR",
      "ADDED_LINES_COLOR",
      "MODIFIED_LINES_COLOR",
      "DELETED_LINES_COLOR",
      "DOCUMENTATION_COLOR",
      "LOOKUP_COLOR",
      "NOTIFICATION_BACKGROUND",
    ]);
  });

  it("pins the attribute keys in order", () => {
    expect(Object.keys(JETBRAINS_ATTRIBUTES)).toEqual([
      "TEXT",
      "DEFAULT_IDENTIFIER",
      "DEFAULT_LOCAL_VARIABLE",
      "DEFAULT_PARAMETER",
      "DEFAULT_GLOBAL_VARIABLE",
      "DEFAULT_INSTANCE_FIELD",
      "DEFAULT_STATIC_FIELD",
      "DEFAULT_OPERATION_SIGN",
      "DEFAULT_BRACES",
      "DEFAULT_BRACKETS",
      "DEFAULT_PARENTHS",
      "DEFAULT_COMMA",
      "DEFAULT_SEMICOLON",
      "DEFAULT_DOT",
      "DEFAULT_LINE_COMMENT",
      "DEFAULT_BLOCK_COMMENT",
      "DEFAULT_DOC_COMMENT",
      "DEFAULT_DOC_MARKUP",
      "DEFAULT_KEYWORD",
      "DEFAULT_DOC_COMMENT_TAG",
      "DEFAULT_TAG",
      "DEFAULT_CLASS_NAME",
      "DEFAULT_CLASS_REFERENCE",
      "DEFAULT_INTERFACE_NAME",
      "DEFAULT_FUNCTION_DECLARATION",
      "DEFAULT_FUNCTION_CALL",
      "DEFAULT_INSTANCE_METHOD",
      "DEFAULT_STATIC_METHOD",
      "DEFAULT_METADATA",
      "DEFAULT_ATTRIBUTE",
      "DEFAULT_STRING",
      "DEFAULT_NUMBER",
      "DEFAULT_CONSTANT",
      "DEFAULT_VALID_STRING_ESCAPE",
      "DEFAULT_INVALID_STRING_ESCAPE",
      "BAD_CHARACTER",
      "WRONG_REFERENCES_ATTRIBUTES",
      "NOT_USED_ELEMENT_ATTRIBUTES",
      "ERRORS_ATTRIBUTES",
      "WARNING_ATTRIBUTES",
      "DEPRECATED_ATTRIBUTES",
      "HYPERLINK_ATTRIBUTES",
      "IDENTIFIER_UNDER_CARET_ATTRIBUTES",
      "WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES",
      "SEARCH_RESULT_ATTRIBUTES",
      "WRITE_SEARCH_RESULT_ATTRIBUTES",
      "TEXT_SEARCH_RESULT_ATTRIBUTES",
      "MATCHED_BRACE_ATTRIBUTES",
      "CONSOLE_NORMAL_OUTPUT",
      "CONSOLE_ERROR_OUTPUT",
      "CONSOLE_USER_INPUT",
      "CONSOLE_SYSTEM_OUTPUT",
      ...ANSI_SLOTS.map(([slot]) => slot),
    ]);
  });

  it("maps the sixteen console slots onto the terminal.ansi keys in order", () => {
    for (const [slot, key] of ANSI_SLOTS) {
      expect(JETBRAINS_ATTRIBUTES[slot], slot).toEqual({
        foreground: { key },
      });
    }
  });

  it("assigns the syntax roles and effects", () => {
    const role = (name: string): unknown =>
      JETBRAINS_ATTRIBUTES[name]?.foreground;
    expect(role("DEFAULT_KEYWORD")).toEqual({ role: "keyword" });
    expect(role("DEFAULT_TAG")).toEqual({ role: "keyword" });
    expect(role("DEFAULT_COMMA")).toEqual({ role: "punctuation" });
    expect(role("DEFAULT_STRING")).toEqual({ role: "string" });
    expect(role("DEFAULT_NUMBER")).toEqual({ role: "constant" });
    expect(role("BAD_CHARACTER")).toEqual({ role: "invalid" });
    expect(role("DEFAULT_CLASS_NAME")).toEqual({ role: "type" });
    expect(role("DEFAULT_FUNCTION_CALL")).toEqual({ role: "function" });
    expect(role("DEFAULT_LINE_COMMENT")).toEqual({ role: "comment" });
    expect(role("DEFAULT_IDENTIFIER")).toEqual({ role: "foreground" });
    expect(JETBRAINS_ATTRIBUTES["TEXT"]).toEqual({
      foreground: { key: "editor.foreground" },
      background: { key: "editor.background" },
    });
    expect(JETBRAINS_ATTRIBUTES["ERRORS_ATTRIBUTES"]).toEqual({
      effectColor: { key: "editorError.foreground" },
      effectType: 2,
    });
    expect(JETBRAINS_ATTRIBUTES["DEPRECATED_ATTRIBUTES"]).toEqual({
      effectColor: { role: "comment" },
      effectType: 3,
    });
    expect(JETBRAINS_ATTRIBUTES["HYPERLINK_ATTRIBUTES"]).toEqual({
      foreground: { key: "textLink.foreground" },
      effectColor: { key: "textLink.foreground" },
      effectType: 1,
    });
    expect(JETBRAINS_ATTRIBUTES["CONSOLE_ERROR_OUTPUT"]).toEqual({
      foreground: { key: "terminal.ansiRed" },
    });
  });

  it("names the parent schemes", () => {
    expect(JETBRAINS_PARENT_SCHEMES).toEqual({
      light: "Default",
      dark: "Darcula",
    });
  });

  it("types the table and the scheme", () => {
    expectTypeOf(JETBRAINS_ATTRIBUTES).toEqualTypeOf<
      Readonly<Record<string, JetbrainsAttribute>>
    >();
    expectTypeOf<JetbrainsTextPair["themes"]>().toEqualTypeOf<
      readonly ThemeVariant[] | undefined
    >();
  });
});

describe("jetbrainsSchemeName and jetbrainsSchemeFileName", () => {
  it("name each variant's scheme and file", () => {
    expect(jetbrainsSchemeName("light")).toBe("M3L Light");
    expect(jetbrainsSchemeName("dark")).toBe("M3L Dark");
    expect(jetbrainsSchemeFileName("light")).toBe("m3l-light.icls");
    expect(jetbrainsSchemeFileName("dark")).toBe("m3l-dark.icls");
  });
});

describe("buildJetbrainsScheme", () => {
  it("sets every colour and attribute, in table order, with name and parent", () => {
    const dark = buildJetbrainsScheme(syntheticTheme());
    expect(Object.keys(dark.colors)).toEqual(Object.keys(JETBRAINS_COLORS));
    expect(Object.keys(dark.attributes)).toEqual(
      Object.keys(JETBRAINS_ATTRIBUTES),
    );
    expect(dark.name).toBe("M3L Dark");
    expect(dark.parent).toBe("Darcula");
    const light = buildJetbrainsScheme(syntheticTheme({}, { type: "light" }));
    expect(light.name).toBe("M3L Light");
    expect(light.parent).toBe("Default");
  });

  it("reads colours from workbench keys and attributes from keys and roles", () => {
    const scheme = buildJetbrainsScheme(
      syntheticTheme({
        "editorCursor.foreground": "#d1789e",
        "terminal.ansiRed": "#963730",
      }),
    );
    expect(scheme.colors["CARET_COLOR"]).toBe("#d1789e");
    expect(scheme.attributes["CONSOLE_RED_OUTPUT"]).toEqual({
      foreground: "#963730",
    });
    expect(scheme.attributes["DEFAULT_KEYWORD"]).toEqual({
      foreground: "#404040",
    });
    expect(scheme.attributes["TEXT"]).toEqual({
      foreground: "#808080",
      background: "#ffffff",
    });
  });

  it("composites a translucent colour over the editor background", () => {
    const scheme = buildJetbrainsScheme(
      syntheticTheme({
        // 0x80 / 255 of black over white: round(127/255 * 255) = 127 = 0x7f.
        "editor.lineHighlightBackground": "#00000080",
        "editor.wordHighlightBackground": "#ff000080",
        "editorError.foreground": "#0000ff80",
      }),
    );
    expect(scheme.colors["CARET_ROW_COLOR"]).toBe("#7f7f7f");
    expect(scheme.attributes["IDENTIFIER_UNDER_CARET_ATTRIBUTES"]).toEqual({
      background: "#ff7f7f",
    });
    expect(scheme.attributes["ERRORS_ATTRIBUTES"]).toEqual({
      effectColor: "#7f7fff",
      effectType: 2,
    });
  });

  it("composites a translucent syntax foreground over the editor background", () => {
    const theme = syntheticTheme();
    const tokenColors = theme.tokenColors.map((rule) =>
      rule.name === "comment"
        ? { ...rule, settings: { foreground: "#ff000080" } }
        : rule,
    );
    const scheme = buildJetbrainsScheme({ ...theme, tokenColors });
    expect(scheme.attributes["DEFAULT_LINE_COMMENT"]).toEqual({
      foreground: "#ff7f7f",
    });
  });

  it("composites console attributes over the terminal background", () => {
    const scheme = buildJetbrainsScheme(
      syntheticTheme({ "terminal.foreground": "#ffffff80" }),
    );
    // 0x80 / 255 of white over black: 128 = 0x80 (over the white editor it
    // would be 0xff).
    expect(scheme.attributes["CONSOLE_NORMAL_OUTPUT"]).toEqual({
      foreground: "#808080",
    });
  });

  it("lowercases what it reads", () => {
    const scheme = buildJetbrainsScheme(
      syntheticTheme({
        "editorCursor.foreground": "#D1789E",
        "terminal.background": "#0A0B0C",
      }),
    );
    expect(scheme.colors["CARET_COLOR"]).toBe("#d1789e");
    expect(scheme.colors["CONSOLE_BACKGROUND_KEY"]).toBe("#0a0b0c");
  });

  it("names the JetBrains colour key when its VS Code colour is missing", () => {
    expect(() =>
      buildJetbrainsScheme(
        without(syntheticTheme(), "editorCursor.foreground"),
      ),
    ).toThrow(/CARET_COLOR.*editorCursor\.foreground/);
  });

  it("names the JetBrains attribute when its VS Code colour is missing", () => {
    expect(() =>
      buildJetbrainsScheme(without(syntheticTheme(), "terminal.ansiRed")),
    ).toThrow(/CONSOLE_ERROR_OUTPUT/);
    expect(() =>
      buildJetbrainsScheme(
        without(syntheticTheme(), "editor.wordHighlightBackground"),
      ),
    ).toThrow(/IDENTIFIER_UNDER_CARET_ATTRIBUTES/);
  });

  it("names the attribute when a role has no tokenColors rule", () => {
    expect(() =>
      buildJetbrainsScheme(syntheticTheme({}, { omitRole: "keyword" })),
    ).toThrow(/DEFAULT_KEYWORD/);
  });

  it("rejects a translucent editor or terminal background", () => {
    expect(() =>
      buildJetbrainsScheme(
        syntheticTheme({ "editor.background": "#ffffff80" }),
      ),
    ).toThrow(/editor\.background.*opaque|opaque.*editor\.background/);
    expect(() =>
      buildJetbrainsScheme(
        syntheticTheme({ "terminal.background": "#00000080" }),
      ),
    ).toThrow(/terminal\.background.*opaque|opaque.*terminal\.background/);
  });

  it("rejects a value that is not a hex colour, naming the key", () => {
    const build = () =>
      buildJetbrainsScheme(
        syntheticTheme({ "editorCursor.foreground": "red" }),
      );
    expect(build).toThrow(TypeError);
    expect(build).toThrow(/CARET_COLOR/);
  });
});

describe("renderIcls", () => {
  const tiny: JetbrainsScheme = {
    name: "M3L Dark",
    parent: "Darcula",
    colors: { CARET_COLOR: "#d1789e", GUTTER_BACKGROUND: "#120E10" },
    attributes: {
      DEFAULT_KEYWORD: { foreground: "#d1789e" },
      ERRORS_ATTRIBUTES: {
        foreground: "#010203",
        background: "#040506",
        effectColor: "#070809",
        effectType: 2,
      },
    },
  };

  it("writes the documented XML exactly", () => {
    expect(renderIcls(tiny)).toBe(
      [
        '<scheme name="M3L Dark" version="142" parent_scheme="Darcula">',
        "  <colors>",
        '    <option name="CARET_COLOR" value="d1789e" />',
        '    <option name="GUTTER_BACKGROUND" value="120e10" />',
        "  </colors>",
        "  <attributes>",
        '    <option name="DEFAULT_KEYWORD">',
        "      <value>",
        '        <option name="FOREGROUND" value="d1789e" />',
        "      </value>",
        "    </option>",
        '    <option name="ERRORS_ATTRIBUTES">',
        "      <value>",
        '        <option name="FOREGROUND" value="010203" />',
        '        <option name="BACKGROUND" value="040506" />',
        '        <option name="EFFECT_COLOR" value="070809" />',
        '        <option name="EFFECT_TYPE" value="2" />',
        "      </value>",
        "    </option>",
        "  </attributes>",
        "</scheme>",
        "",
      ].join("\n"),
    );
  });

  it("is deterministic and has no XML declaration", () => {
    expect(renderIcls(tiny)).toBe(renderIcls(tiny));
    expect(renderIcls(tiny).startsWith("<scheme ")).toBe(true);
  });

  it("escapes & < > and quotes in attribute values", () => {
    const xml = renderIcls({ ...tiny, name: 'a&b<c>"d', parent: "p&q" });
    expect(xml).toContain('name="a&amp;b&lt;c&gt;&quot;d"');
    expect(xml).toContain('parent_scheme="p&amp;q"');
  });

  it("round-trips through parseIcls to the flat map", () => {
    expect(parseIcls(renderIcls(tiny))).toEqual({
      CARET_COLOR: "#d1789e",
      GUTTER_BACKGROUND: "#120e10",
      "DEFAULT_KEYWORD.FOREGROUND": "#d1789e",
      "ERRORS_ATTRIBUTES.FOREGROUND": "#010203",
      "ERRORS_ATTRIBUTES.BACKGROUND": "#040506",
      "ERRORS_ATTRIBUTES.EFFECT_COLOR": "#070809",
    });
  });
});

describe("parseIcls", () => {
  it("rejects a value that is not six hex digits, naming the key", () => {
    const xml = renderIcls({
      name: "x",
      parent: "Default",
      colors: { CARET_COLOR: "#d1789e" },
      attributes: {},
    }).replace("d1789e", "d1789");
    expect(() => parseIcls(xml)).toThrow(/CARET_COLOR/);
  });
});

describe("JETBRAINS_TEXT_PAIRS", () => {
  const applies = (pair: JetbrainsTextPair, theme: ThemeVariant): boolean =>
    pair.themes === undefined || pair.themes.includes(theme);

  it("checks every non-console foreground on its own background, or the editor's", () => {
    for (const [name, attribute] of Object.entries(JETBRAINS_ATTRIBUTES)) {
      if (name.startsWith("CONSOLE_") || attribute.foreground === undefined)
        continue;
      const bg =
        attribute.background === undefined
          ? "TEXT.BACKGROUND"
          : `${name}.BACKGROUND`;
      expect(
        JETBRAINS_TEXT_PAIRS.some(
          (p) => p.fg === `${name}.FOREGROUND` && p.bg === bg,
        ),
        name,
      ).toBe(true);
    }
  });

  it("repaints search matches with the VS Code find-match foregrounds", () => {
    expect(
      JETBRAINS_ATTRIBUTES["SEARCH_RESULT_ATTRIBUTES"]?.foreground,
    ).toEqual({
      key: "editor.findMatchHighlightForeground",
    });
    expect(
      JETBRAINS_ATTRIBUTES["WRITE_SEARCH_RESULT_ATTRIBUTES"]?.foreground,
    ).toEqual({ key: "editor.findMatchHighlightForeground" });
    expect(
      JETBRAINS_ATTRIBUTES["TEXT_SEARCH_RESULT_ATTRIBUTES"]?.foreground,
    ).toEqual({ key: "editor.findMatchForeground" });
  });

  it("checks the editor foreground on each highlight background", () => {
    const backgrounds = [
      "CARET_ROW_COLOR",
      "SELECTION_BACKGROUND",
      "SELECTION_BACKGROUND_INACTIVE",
      "IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
      "WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
      "SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
      "WRITE_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
      "TEXT_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
      "MATCHED_BRACE_ATTRIBUTES.BACKGROUND",
    ];
    for (const bg of backgrounds) {
      expect(
        JETBRAINS_TEXT_PAIRS.some(
          (p) => p.fg === "TEXT.FOREGROUND" && p.bg === bg,
        ),
        `TEXT.FOREGROUND on ${bg}`,
      ).toBe(true);
    }
  });

  it("checks every syntax role on each highlight that keeps syntax colours", () => {
    const keepsSyntax = [
      "CARET_ROW_COLOR",
      "SELECTION_BACKGROUND",
      "SELECTION_BACKGROUND_INACTIVE",
      "IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
      "WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
      "MATCHED_BRACE_ATTRIBUTES.BACKGROUND",
    ];
    const repainted = [
      "SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
      "WRITE_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
      "TEXT_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
    ];
    for (const role of SYNTAX_ROLE_NAMES) {
      const carriers = Object.entries(JETBRAINS_ATTRIBUTES)
        .filter(
          ([, a]) =>
            a.foreground !== undefined &&
            "role" in a.foreground &&
            a.foreground.role === role,
        )
        .map(([name]) => `${name}.FOREGROUND`);
      for (const bg of keepsSyntax) {
        expect(
          JETBRAINS_TEXT_PAIRS.some(
            (p) => p.bg === bg && carriers.includes(p.fg),
          ),
          `${role} on ${bg}`,
        ).toBe(true);
      }
      for (const bg of repainted) {
        expect(
          JETBRAINS_TEXT_PAIRS.some(
            (p) => p.bg === bg && carriers.includes(p.fg),
          ),
          `${role} on ${bg}`,
        ).toBe(false);
      }
    }
  });

  it("checks the line numbers on the gutter and the console outputs on the console background", () => {
    for (const fg of ["LINE_NUMBERS_COLOR", "LINE_NUMBER_ON_CARET_ROW_COLOR"]) {
      expect(
        JETBRAINS_TEXT_PAIRS.some(
          (p) => p.fg === fg && p.bg === "GUTTER_BACKGROUND",
        ),
        fg,
      ).toBe(true);
    }
    for (const name of [
      "CONSOLE_NORMAL_OUTPUT",
      "CONSOLE_ERROR_OUTPUT",
      "CONSOLE_USER_INPUT",
      "CONSOLE_SYSTEM_OUTPUT",
    ]) {
      expect(
        JETBRAINS_TEXT_PAIRS.some(
          (p) =>
            p.fg === `${name}.FOREGROUND` && p.bg === "CONSOLE_BACKGROUND_KEY",
        ),
        name,
      ).toBe(true);
    }
  });

  it("checks every ANSI slot exactly once in both themes", () => {
    for (const theme of THEME_VARIANTS) {
      for (const [slot] of ANSI_SLOTS) {
        const key = `${slot}.FOREGROUND`;
        const pairs = JETBRAINS_TEXT_PAIRS.filter(
          (p) => (p.fg === key || p.bg === key) && applies(p, theme),
        );
        expect(pairs, `${theme} ${slot}`).toHaveLength(1);
      }
    }
  });

  it("checks the background-side slots against the normal output, per theme", () => {
    const sides: [ThemeVariant, string][] = [
      ["light", "CONSOLE_GRAY_OUTPUT"],
      ["light", "CONSOLE_WHITE_OUTPUT"],
      ["dark", "CONSOLE_BLACK_OUTPUT"],
    ];
    for (const [theme, slot] of sides) {
      expect(
        JETBRAINS_TEXT_PAIRS.some(
          (p) =>
            p.fg === "CONSOLE_NORMAL_OUTPUT.FOREGROUND" &&
            p.bg === `${slot}.FOREGROUND` &&
            p.themes?.length === 1 &&
            p.themes[0] === theme,
        ),
        `${theme} ${slot}`,
      ).toBe(true);
    }
  });
});

describe("the JetBrains schemes built from the vendored tokens", () => {
  const built = new Map<string, string>();
  const themes = new Map<ThemeVariant, VscodeColorTheme>();

  beforeAll(async () => {
    const config = defineConfig(
      { tokens: [resolverFile.href] },
      { cwd: repoRoot },
    );
    const { resolver } = await parse(
      [{ filename: resolverFile, src: await readFile(resolverFile, "utf8") }],
      { config },
    );
    for (const variant of THEME_VARIANTS) {
      themes.set(
        variant,
        buildVscodeTheme(
          paletteFromTokens(resolver.apply({ theme: variant })),
          variant,
        ),
      );
    }
    const plugin = jetbrainsSchemePlugin();
    expect(plugin.name).toBe("m3l-jetbrains-scheme");
    const context = {
      resolver,
      outputFile: (filename: string, contents: string | Buffer) => {
        built.set(filename, String(contents));
      },
    } as unknown as BuildHookOptions;
    await plugin.build?.(context);
  });

  it("writes one scheme per variant", () => {
    expect([...built.keys()]).toEqual(
      THEME_VARIANTS.map((v) => `jetbrains/${jetbrainsSchemeFileName(v)}`),
    );
  });

  describe.each(THEME_VARIANTS)("%s", (variant) => {
    const xml = (): string =>
      built.get(`jetbrains/${jetbrainsSchemeFileName(variant)}`) ?? "";
    const theme = (): VscodeColorTheme => {
      const found = themes.get(variant);
      if (found === undefined) throw new Error(`no ${variant} theme`);
      return found;
    };

    it("carries the VS Code terminal.ansi colours in the console slots", () => {
      const flat = parseIcls(xml());
      for (const [slot, key] of ANSI_SLOTS) {
        expect(flat[`${slot}.FOREGROUND`], slot).toBe(
          theme().colors[key]?.toLowerCase(),
        );
      }
    });

    it("carries the keyword role colour in DEFAULT_KEYWORD", () => {
      const keyword = theme().tokenColors.find((r) => r.name === "keyword");
      expect(parseIcls(xml())["DEFAULT_KEYWORD.FOREGROUND"]).toBe(
        keyword?.settings.foreground?.toLowerCase(),
      );
    });

    it("builds and renders the same document the plugin wrote", () => {
      expect(xml()).toBe(renderIcls(buildJetbrainsScheme(theme())));
    });

    it("passes 4.5:1 on every text pair", () => {
      const flat = parseIcls(xml());
      const read = (key: string): string => {
        const value = Object.hasOwn(flat, key) ? flat[key] : undefined;
        if (value === undefined) throw new Error(`no ${key} in the scheme`);
        return value;
      };
      for (const pair of JETBRAINS_TEXT_PAIRS) {
        if (pair.themes !== undefined && !pair.themes.includes(variant))
          continue;
        expect(
          contrastRatio(read(pair.fg), read(pair.bg)),
          `${pair.fg} on ${pair.bg}`,
        ).toBeGreaterThanOrEqual(TEXT_FLOOR);
      }
    });

    it("matches the committed copy in jetbrains/", async () => {
      const file = new URL(
        `jetbrains/${jetbrainsSchemeFileName(variant)}`,
        repoRoot,
      );
      const committed = await readFile(file, "utf8");
      expect(
        committed,
        "jetbrains/ is stale: run pnpm build, then copy dist/themes/jetbrains/*.icls to jetbrains/",
      ).toBe(xml());
    });
  });
});

describe("bin/check-contrast.mjs on the JetBrains schemes", () => {
  const script = fileURLToPath(new URL("bin/check-contrast.mjs", repoRoot));

  /** A built dist/ with passing VS Code, Ghostty and iTerm2 fixtures and the given schemes and pairs. */
  async function withDist(
    schemes: JetbrainsScheme | undefined,
    pairs: string,
    body: (dir: string) => void,
  ): Promise<void> {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-jetbrains-dist-"));
    try {
      for (const sub of [
        "themes/vscode",
        "vscode",
        "themes/ghostty",
        "ghostty",
        "themes/iterm2",
        "iterm2",
        "themes/jetbrains",
        "jetbrains",
      ]) {
        await mkdir(path.join(dir, sub), { recursive: true });
      }
      await writeFile(
        path.join(dir, "vscode", "workbench-colors.js"),
        'export const TEXT_PAIRS = [{ fg: "fg", bg: ["bg"] }];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n',
      );
      await writeFile(
        path.join(dir, "ghostty", "theme.js"),
        'export const GHOSTTY_TEXT_PAIRS = [{ fg: "foreground", bg: "background" }];\n',
      );
      await writeFile(
        path.join(dir, "iterm2", "preset.js"),
        'export const ITERM2_TEXT_PAIRS = [{ fg: "Foreground Color", bg: "Background Color" }];\n',
      );
      // A passing Zed family, because the Zed check runs after iTerm2.
      await mkdir(path.join(dir, "zed"), { recursive: true });
      await mkdir(path.join(dir, "themes", "zed"), { recursive: true });
      await writeFile(
        path.join(dir, "zed", "theme.js"),
        'export const ZED_TEXT_PAIRS = [{ fg: "a", bg: ["b"] }];\n',
      );
      const zedStyle = { a: "#000000", b: "#ffffff" };
      await writeFile(
        path.join(dir, "themes", "zed", "m3l.json"),
        JSON.stringify({
          themes: [
            { appearance: "light", style: zedStyle },
            { appearance: "dark", style: zedStyle },
          ],
        }),
      );
      // A passing Windows Terminal build, because that check runs after Zed.
      await mkdir(path.join(dir, "themes", "windows-terminal"), {
        recursive: true,
      });
      await mkdir(path.join(dir, "windows-terminal"), { recursive: true });
      await writeFile(
        path.join(dir, "themes", "windows-terminal", "m3l.json"),
        JSON.stringify({
          schemes: ["M3L Light", "M3L Dark"].map((name) => ({
            name,
            foreground: "#000000",
            background: "#ffffff",
          })),
        }),
      );
      await writeFile(
        path.join(dir, "windows-terminal", "scheme.js"),
        'export const WINDOWS_TERMINAL_TEXT_PAIRS = [{ fg: "foreground", bg: ["background"] }];\n' +
          'export const windowsTerminalSchemeName = (v) => v === "light" ? "M3L Light" : "M3L Dark";\n',
      );
      await writeFile(path.join(dir, "jetbrains", "scheme.js"), pairs);
      for (const variant of THEME_VARIANTS) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({
            colors: { fg: "#000000", bg: "#ffffff" },
            tokenColors: [],
          }),
        );
        await writeFile(
          path.join(dir, "themes", "ghostty", `m3l-${variant}`),
          "foreground = #000000\nbackground = #ffffff\n",
        );
        await writeFile(
          path.join(dir, "themes", "iterm2", `m3l-${variant}.itermcolors`),
          renderItermColors({
            "Foreground Color": "#000000",
            "Background Color": "#ffffff",
          }),
        );
        if (schemes !== undefined) {
          await writeFile(
            path.join(
              dir,
              "themes",
              "jetbrains",
              jetbrainsSchemeFileName(variant),
            ),
            renderIcls(schemes),
          );
        }
      }
      body(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  const scheme = (keyword: string): JetbrainsScheme => ({
    name: "x",
    parent: "Default",
    colors: {},
    attributes: {
      TEXT: { foreground: "#000000", background: "#ffffff" },
      DEFAULT_KEYWORD: { foreground: keyword },
    },
  });
  const run = (dir: string) =>
    spawnSync(process.execPath, [script, "--dist", dir], { encoding: "utf8" });
  const onePair =
    'export const JETBRAINS_TEXT_PAIRS = [{ fg: "TEXT.FOREGROUND", bg: "TEXT.BACKGROUND" }, { fg: "DEFAULT_KEYWORD.FOREGROUND", bg: "TEXT.BACKGROUND", themes: ["dark"] }];\n';

  it("passes and reports the jetbrains set", async () => {
    await withDist(scheme("#963730"), onePair, (dir) => {
      const result = run(dir);
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/ok jetbrains: all 3 pairs/);
    });
  });

  it("exits 1 and names the failing scheme pair", async () => {
    await withDist(scheme("#eeeeee"), onePair, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/jetbrains: 1 of 3 pairs/);
      expect(result.stderr).toMatch(
        /dark\s+DEFAULT_KEYWORD\.FOREGROUND on TEXT\.BACKGROUND/,
      );
    });
  });

  it("exits 2 and says to build first when the schemes are missing", async () => {
    await withDist(undefined, onePair, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
    });
  });

  it("exits 2 when the built JETBRAINS_TEXT_PAIRS is empty", async () => {
    await withDist(
      scheme("#963730"),
      "export const JETBRAINS_TEXT_PAIRS = [];\n",
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(/exports no JETBRAINS_TEXT_PAIRS/);
      },
    );
  });

  it("exits 2 when a pair names a key the scheme lacks", async () => {
    await withDist(
      {
        name: "x",
        parent: "Default",
        colors: {},
        attributes: {
          TEXT: { foreground: "#000000", background: "#ffffff" },
        },
      },
      onePair,
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(
          /DEFAULT_KEYWORD\.FOREGROUND is not in the theme/,
        );
      },
    );
  });
});
