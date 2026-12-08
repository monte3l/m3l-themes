/**
 * Builds JetBrains editor colour schemes (`.icls`) from a built VS Code
 * theme document (tracker: M3L-211). The syntax colours of decision 0001 and
 * the ANSI palette of decision 0004 are resolved once for VS Code, so
 * JetBrains reads the same values instead of mapping the tokens a second
 * time.
 */
import { SYNTAX_ROLE_NAMES, type SyntaxRole } from "../vscode/syntax.js";
import {
  themeName,
  type ThemeVariant,
  type VscodeColorTheme,
} from "../vscode/theme.js";

/**
 * The name a variant's scheme carries inside JetBrains, the same as the VS
 * Code theme's.
 *
 * @example
 * ```ts
 * import { jetbrainsSchemeName } from "./scheme.js";
 *
 * jetbrainsSchemeName("dark"); // "M3L Dark"
 * ```
 */
export function jetbrainsSchemeName(variant: ThemeVariant): string {
  return themeName(variant);
}

/**
 * The file name a variant's scheme is written to, in
 * `dist/themes/jetbrains/` and in the committed `jetbrains/` folder.
 *
 * @example
 * ```ts
 * import { jetbrainsSchemeFileName } from "./scheme.js";
 *
 * jetbrainsSchemeFileName("dark"); // "m3l-dark.icls"
 * ```
 */
export function jetbrainsSchemeFileName(variant: ThemeVariant): string {
  return `m3l-${variant}.icls`;
}

/**
 * The bundled JetBrains scheme each variant inherits every unset key from.
 *
 * @example
 * ```ts
 * import { JETBRAINS_PARENT_SCHEMES } from "./scheme.js";
 *
 * JETBRAINS_PARENT_SCHEMES.dark; // "Darcula"
 * ```
 */
export const JETBRAINS_PARENT_SCHEMES: Readonly<Record<ThemeVariant, string>> =
  {
    light: "Default",
    dark: "Darcula",
  };

/**
 * Every colour option an m3l JetBrains scheme sets, and the VS Code workbench
 * key it is read from, in the order the scheme writes them.
 *
 * @example
 * ```ts
 * import { JETBRAINS_COLORS } from "./scheme.js";
 *
 * JETBRAINS_COLORS.CARET_COLOR; // "editorCursor.foreground"
 * ```
 */
export const JETBRAINS_COLORS: Readonly<Record<string, string>> = {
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
};

/**
 * Where a scheme attribute colour is read from: the foreground of the VS Code
 * `tokenColors` rule named after a syntax role, or a workbench colour key.
 *
 * @example
 * ```ts
 * import type { JetbrainsAttribute } from "./scheme.js";
 *
 * const keyword: JetbrainsAttribute = { foreground: { role: "keyword" } };
 * const caret: JetbrainsAttribute = {
 *   background: { key: "editor.wordHighlightBackground" },
 * };
 * ```
 */
export interface JetbrainsAttribute {
  /** The text colour. */
  readonly foreground?:
    { readonly role: SyntaxRole } | { readonly key: string };
  /** The colour under the text. */
  readonly background?:
    { readonly role: SyntaxRole } | { readonly key: string };
  /** The colour of the effect line. */
  readonly effectColor?:
    { readonly role: SyntaxRole } | { readonly key: string };
  /** The effect as JetBrains numbers it: 1 underscore, 2 wave underscore, 3 strikeout. */
  readonly effectType?: 1 | 2 | 3;
}

/** An attribute whose text takes a syntax role's colour. */
const roleText = (role: SyntaxRole): JetbrainsAttribute => ({
  foreground: { role },
});

/** An attribute whose text takes a workbench colour. */
const keyText = (key: string): JetbrainsAttribute => ({ foreground: { key } });

/** An attribute drawn on a workbench background colour. */
const keyBackground = (key: string): JetbrainsAttribute => ({
  background: { key },
});

/**
 * A search-match attribute: VS Code repaints the text of a find match with
 * its own foreground, so the scheme does too, and syntax colours never sit
 * on the stronger match background (decision 0007, tracker: M3L-223).
 */
const keyMatch = (
  background: string,
  foreground: string,
): JetbrainsAttribute => ({
  foreground: { key: foreground },
  background: { key: background },
});

/**
 * The sixteen JetBrains console slots and the VS Code ANSI keys, in ANSI
 * order. JetBrains names ANSI 7 `GRAY`, ANSI 8 `DARKGRAY` and ANSI 15 `WHITE`.
 */
const ANSI_SLOTS: readonly (readonly [string, string])[] = [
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
];

/**
 * Every attribute an m3l JetBrains scheme sets, and where each of its colours
 * is read from, in the order the scheme writes them. Syntax attributes take
 * the decision 0001 role colours, and the console slots the decision 0004
 * ANSI palette.
 *
 * @example
 * ```ts
 * import { JETBRAINS_ATTRIBUTES } from "./scheme.js";
 *
 * JETBRAINS_ATTRIBUTES.DEFAULT_KEYWORD; // { foreground: { role: "keyword" } }
 * ```
 */
export const JETBRAINS_ATTRIBUTES: Readonly<
  Record<string, JetbrainsAttribute>
> = {
  TEXT: {
    foreground: { key: "editor.foreground" },
    background: { key: "editor.background" },
  },
  DEFAULT_IDENTIFIER: roleText("foreground"),
  DEFAULT_LOCAL_VARIABLE: roleText("foreground"),
  DEFAULT_PARAMETER: roleText("foreground"),
  DEFAULT_GLOBAL_VARIABLE: roleText("foreground"),
  DEFAULT_INSTANCE_FIELD: roleText("foreground"),
  DEFAULT_STATIC_FIELD: roleText("foreground"),
  DEFAULT_OPERATION_SIGN: roleText("punctuation"),
  DEFAULT_BRACES: roleText("punctuation"),
  DEFAULT_BRACKETS: roleText("punctuation"),
  DEFAULT_PARENTHS: roleText("punctuation"),
  DEFAULT_COMMA: roleText("punctuation"),
  DEFAULT_SEMICOLON: roleText("punctuation"),
  DEFAULT_DOT: roleText("punctuation"),
  DEFAULT_LINE_COMMENT: roleText("comment"),
  DEFAULT_BLOCK_COMMENT: roleText("comment"),
  DEFAULT_DOC_COMMENT: roleText("comment"),
  DEFAULT_DOC_MARKUP: roleText("comment"),
  DEFAULT_KEYWORD: roleText("keyword"),
  DEFAULT_DOC_COMMENT_TAG: roleText("keyword"),
  DEFAULT_TAG: roleText("keyword"),
  DEFAULT_CLASS_NAME: roleText("type"),
  DEFAULT_CLASS_REFERENCE: roleText("type"),
  DEFAULT_INTERFACE_NAME: roleText("type"),
  DEFAULT_FUNCTION_DECLARATION: roleText("function"),
  DEFAULT_FUNCTION_CALL: roleText("function"),
  DEFAULT_INSTANCE_METHOD: roleText("function"),
  DEFAULT_STATIC_METHOD: roleText("function"),
  DEFAULT_METADATA: roleText("function"),
  DEFAULT_ATTRIBUTE: roleText("function"),
  DEFAULT_STRING: roleText("string"),
  DEFAULT_NUMBER: roleText("constant"),
  DEFAULT_CONSTANT: roleText("constant"),
  DEFAULT_VALID_STRING_ESCAPE: roleText("constant"),
  DEFAULT_INVALID_STRING_ESCAPE: roleText("invalid"),
  BAD_CHARACTER: roleText("invalid"),
  WRONG_REFERENCES_ATTRIBUTES: roleText("invalid"),
  NOT_USED_ELEMENT_ATTRIBUTES: roleText("comment"),
  ERRORS_ATTRIBUTES: {
    effectColor: { key: "editorError.foreground" },
    effectType: 2,
  },
  WARNING_ATTRIBUTES: {
    effectColor: { key: "editorWarning.foreground" },
    effectType: 2,
  },
  DEPRECATED_ATTRIBUTES: {
    effectColor: { role: "comment" },
    effectType: 3,
  },
  HYPERLINK_ATTRIBUTES: {
    foreground: { key: "textLink.foreground" },
    effectColor: { key: "textLink.foreground" },
    effectType: 1,
  },
  IDENTIFIER_UNDER_CARET_ATTRIBUTES: keyBackground(
    "editor.wordHighlightBackground",
  ),
  WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES: keyBackground(
    "editor.wordHighlightStrongBackground",
  ),
  SEARCH_RESULT_ATTRIBUTES: keyMatch(
    "editor.findMatchHighlightBackground",
    "editor.findMatchHighlightForeground",
  ),
  WRITE_SEARCH_RESULT_ATTRIBUTES: keyMatch(
    "editor.findMatchHighlightBackground",
    "editor.findMatchHighlightForeground",
  ),
  TEXT_SEARCH_RESULT_ATTRIBUTES: keyMatch(
    "editor.findMatchBackground",
    "editor.findMatchForeground",
  ),
  MATCHED_BRACE_ATTRIBUTES: keyBackground("editorBracketMatch.background"),
  CONSOLE_NORMAL_OUTPUT: keyText("terminal.foreground"),
  CONSOLE_ERROR_OUTPUT: keyText("terminal.ansiRed"),
  CONSOLE_USER_INPUT: keyText("terminal.ansiGreen"),
  CONSOLE_SYSTEM_OUTPUT: keyText("terminal.ansiBrightBlack"),
  ...Object.fromEntries(
    ANSI_SLOTS.map(([slot, key]): [string, JetbrainsAttribute] => [
      slot,
      keyText(key),
    ]),
  ),
};

/**
 * A JetBrains editor colour scheme, with every colour a lowercase opaque
 * `#rrggbb`.
 *
 * @example
 * ```ts
 * import type { JetbrainsScheme } from "./scheme.js";
 *
 * const scheme: JetbrainsScheme = {
 *   name: "M3L Dark",
 *   parent: "Darcula",
 *   colors: { CARET_COLOR: "#d1789e" },
 *   attributes: { DEFAULT_KEYWORD: { foreground: "#d1789e" } },
 * };
 * ```
 */
export interface JetbrainsScheme {
  /** The scheme name, see {@link jetbrainsSchemeName}. */
  readonly name: string;
  /** The bundled scheme it inherits from, see {@link JETBRAINS_PARENT_SCHEMES}. */
  readonly parent: string;
  /** Colour option name to `#rrggbb`. */
  readonly colors: Readonly<Record<string, string>>;
  /** Attribute name to its `#rrggbb` colours and effect type. */
  readonly attributes: Readonly<
    Record<
      string,
      {
        readonly foreground?: string;
        readonly background?: string;
        readonly effectColor?: string;
        readonly effectType?: 1 | 2 | 3;
      }
    >
  >;
}

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i;

/** A colour as byte channels and a byte alpha. */
interface Bytes {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/** Parses `#rrggbb[aa]`, or throws a TypeError naming the scheme key. */
function parseHex(key: string, source: string, value: string): Bytes {
  const match = HEX_RE.exec(value);
  if (match === null) {
    throw new TypeError(
      `JetBrains ${key} reads VS Code ${source}, whose value ${JSON.stringify(value)} is not #rrggbb or #rrggbbaa`,
    );
  }
  const [, r = "", g = "", b = "", a = "ff"] = match;
  return {
    r: Number.parseInt(r, 16),
    g: Number.parseInt(g, 16),
    b: Number.parseInt(b, 16),
    a: Number.parseInt(a, 16),
  };
}

/** A byte as two lowercase hex digits. */
const byteHex = (byte: number): string => byte.toString(16).padStart(2, "0");

/** Composites `top` over the opaque `base` into a lowercase `#rrggbb`. */
function over(top: Bytes, base: Bytes): string {
  const alpha = top.a / 255;
  const channel = (f: number, under: number): string =>
    byteHex(Math.round(alpha * f + (1 - alpha) * under));
  return `#${channel(top.r, base.r)}${channel(top.g, base.g)}${channel(top.b, base.b)}`;
}

/** The attribute colour slots, in the order a scheme writes them. */
const ATTRIBUTE_SLOTS = ["foreground", "background", "effectColor"] as const;

/**
 * Builds one JetBrains scheme from a VS Code theme document. JetBrains
 * stores opaque colours only, so a translucent colour is composited over the
 * editor background, or over the terminal background for
 * `CONSOLE_BACKGROUND_KEY` and the `CONSOLE_*` attributes, the way the VS
 * Code contrast gate composites it.
 *
 * @param theme - a theme as `buildVscodeTheme` returns it; its `type` picks
 *   the scheme name and parent.
 * @returns every {@link JETBRAINS_COLORS} and {@link JETBRAINS_ATTRIBUTES}
 *   key, in table order, with lowercase opaque `#rrggbb` colours.
 * @throws Error naming the JetBrains key when its VS Code colour is missing
 *   or its role has no `tokenColors` rule, or when the editor or terminal
 *   background is translucent.
 * @throws TypeError naming the JetBrains key when a colour is not `#rrggbb`
 *   or `#rrggbbaa`.
 *
 * @example
 * ```ts
 * import { buildJetbrainsScheme } from "./scheme.js";
 * import { buildVscodeTheme } from "../vscode/theme.js";
 *
 * const scheme = buildJetbrainsScheme(buildVscodeTheme(palette, "dark"));
 * scheme.parent; // "Darcula"
 * ```
 */
export function buildJetbrainsScheme(theme: VscodeColorTheme): JetbrainsScheme {
  const readKey = (name: string, key: string): Bytes => {
    const value = Object.hasOwn(theme.colors, key)
      ? theme.colors[key]
      : undefined;
    if (typeof value !== "string") {
      throw new Error(
        `JetBrains ${name} reads VS Code colour ${key}, which is not in the theme`,
      );
    }
    return parseHex(name, `colour ${key}`, value);
  };
  const readRole = (name: string, role: SyntaxRole): Bytes => {
    const rule = theme.tokenColors.find((r) => r.name === role);
    const value = rule?.settings.foreground;
    if (value === undefined) {
      throw new Error(
        `JetBrains ${name} reads the ${role} syntax role, which has no tokenColors rule with a foreground`,
      );
    }
    return parseHex(name, `role ${role}`, value);
  };
  const opaqueBase = (name: string, key: string): Bytes => {
    const base = readKey(name, key);
    if (base.a !== 255) {
      throw new Error(
        `JetBrains ${name} must be opaque, but ${key} is translucent`,
      );
    }
    return base;
  };
  const editor = opaqueBase("TEXT.BACKGROUND", "editor.background");
  const terminal = opaqueBase("CONSOLE_BACKGROUND_KEY", "terminal.background");

  const colors: Record<string, string> = {};
  for (const [name, key] of Object.entries(JETBRAINS_COLORS)) {
    const base = name === "CONSOLE_BACKGROUND_KEY" ? terminal : editor;
    colors[name] = over(readKey(name, key), base);
  }

  const attributes: Record<string, JetbrainsScheme["attributes"][string]> = {};
  for (const [name, attribute] of Object.entries(JETBRAINS_ATTRIBUTES)) {
    const base = name.startsWith("CONSOLE_") ? terminal : editor;
    const resolved: {
      foreground?: string;
      background?: string;
      effectColor?: string;
      effectType?: 1 | 2 | 3;
    } = {};
    for (const slot of ATTRIBUTE_SLOTS) {
      const source = attribute[slot];
      if (source === undefined) continue;
      const bytes =
        "role" in source
          ? readRole(name, source.role)
          : readKey(name, source.key);
      resolved[slot] = over(bytes, base);
    }
    if (attribute.effectType !== undefined) {
      resolved.effectType = attribute.effectType;
    }
    attributes[name] = resolved;
  }

  return {
    name: jetbrainsSchemeName(theme.type),
    parent: JETBRAINS_PARENT_SCHEMES[theme.type],
    colors,
    attributes,
  };
}

/** Escapes the XML special characters in an attribute value. */
function xmlAttr(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** A colour as the six lowercase hex digits a scheme stores, or a TypeError naming the key. */
function schemeHex(key: string, value: string): string {
  const match = /^#([0-9a-f]{6})$/i.exec(value);
  if (match === null) {
    throw new TypeError(
      `JetBrains ${key} is ${JSON.stringify(value)}, not an opaque #rrggbb`,
    );
  }
  return (match[1] ?? "").toLowerCase();
}

/** The `.icls` option name of each attribute colour slot. */
const OPTION_NAMES: Readonly<Record<(typeof ATTRIBUTE_SLOTS)[number], string>> =
  {
    foreground: "FOREGROUND",
    background: "BACKGROUND",
    effectColor: "EFFECT_COLOR",
  };

/**
 * Renders a scheme as the `.icls` XML JetBrains IDEs import, with two-space
 * indentation and a trailing newline. It writes no XML declaration and no
 * creation metadata, so the same scheme always renders the same bytes.
 *
 * @param scheme - see {@link buildJetbrainsScheme}.
 * @returns the `.icls` file contents.
 * @throws TypeError naming the key when a colour is not an opaque `#rrggbb`.
 *
 * @example
 * ```ts
 * import { renderIcls } from "./scheme.js";
 *
 * renderIcls({
 *   name: "M3L Dark",
 *   parent: "Darcula",
 *   colors: { CARET_COLOR: "#d1789e" },
 *   attributes: {},
 * }).startsWith('<scheme name="M3L Dark"'); // true
 * ```
 */
export function renderIcls(scheme: JetbrainsScheme): string {
  const lines = [
    `<scheme name="${xmlAttr(scheme.name)}" version="142" parent_scheme="${xmlAttr(scheme.parent)}">`,
    "  <colors>",
  ];
  for (const [name, value] of Object.entries(scheme.colors)) {
    lines.push(
      `    <option name="${xmlAttr(name)}" value="${schemeHex(name, value)}" />`,
    );
  }
  lines.push("  </colors>", "  <attributes>");
  for (const [name, attribute] of Object.entries(scheme.attributes)) {
    lines.push(`    <option name="${xmlAttr(name)}">`, "      <value>");
    for (const slot of ATTRIBUTE_SLOTS) {
      const value = attribute[slot];
      if (value === undefined) continue;
      const option = OPTION_NAMES[slot];
      lines.push(
        `        <option name="${option}" value="${schemeHex(`${name}.${option}`, value)}" />`,
      );
    }
    if (attribute.effectType !== undefined) {
      lines.push(
        `        <option name="EFFECT_TYPE" value="${String(attribute.effectType)}" />`,
      );
    }
    lines.push("      </value>", "    </option>");
  }
  lines.push("  </attributes>", "</scheme>", "");
  return lines.join("\n");
}

/**
 * A text colour and the colour it sits on, both flat scheme keys (a colour
 * option name, or `<ATTRIBUTE>.<OPTION>`), checked at 4.5:1.
 *
 * @example
 * ```ts
 * import type { JetbrainsTextPair } from "./scheme.js";
 *
 * const pair: JetbrainsTextPair = {
 *   fg: "DEFAULT_KEYWORD.FOREGROUND",
 *   bg: "TEXT.BACKGROUND",
 * };
 * ```
 */
export interface JetbrainsTextPair {
  /** The flat key of the text colour. */
  readonly fg: string;
  /** The flat key of the colour under it. */
  readonly bg: string;
  /** The themes the pair is checked in; absent means both. */
  readonly themes?: readonly ThemeVariant[];
}

/**
 * The backgrounds the editor draws under text to highlight it. The editor
 * text colour is checked on each, and so is every syntax role on each one
 * whose attribute sets no foreground of its own (decision 0007, tracker:
 * M3L-223). Scheme colours are opaque, so a highlight replaces the caret row
 * under it rather than stacking on it.
 */
const HIGHLIGHT_BACKGROUNDS = [
  "CARET_ROW_COLOR",
  "SELECTION_BACKGROUND",
  "SELECTION_BACKGROUND_INACTIVE",
  "IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
  "WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES.BACKGROUND",
  "SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
  "WRITE_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
  "TEXT_SEARCH_RESULT_ATTRIBUTES.BACKGROUND",
  "MATCHED_BRACE_ATTRIBUTES.BACKGROUND",
] as const;

/** The console slots that sit on the background side in a theme (decision 0004). */
const BACKGROUND_SIDE: Readonly<Record<ThemeVariant, readonly string[]>> = {
  light: ["CONSOLE_GRAY_OUTPUT", "CONSOLE_WHITE_OUTPUT"],
  dark: ["CONSOLE_BLACK_OUTPUT"],
};

/** The attribute that carries each syntax role's colour, one per role. */
const ROLE_ATTRIBUTES: readonly string[] = SYNTAX_ROLE_NAMES.map((role) => {
  const found = Object.entries(JETBRAINS_ATTRIBUTES).find(
    ([, attribute]) =>
      attribute.foreground !== undefined &&
      "role" in attribute.foreground &&
      attribute.foreground.role === role,
  );
  if (found === undefined) {
    throw new Error(`no JetBrains attribute carries the ${role} role`);
  }
  return found[0];
});

/** Whether a highlight background's attribute paints its own text colour. */
function repaintsText(background: string): boolean {
  const [name] = background.split(".");
  return (
    name !== undefined && JETBRAINS_ATTRIBUTES[name]?.foreground !== undefined
  );
}

/**
 * The text pairs every scheme must pass at 4.5:1: each non-console
 * foreground on the editor background (on its own background, for an
 * attribute that sets one), the editor text colour and every syntax role on
 * each highlight background that keeps syntax colours, the line numbers on
 * the gutter,
 * and the console outputs on the console background. A console ANSI slot on
 * the text side
 * is checked on the console background; one on the background side is
 * checked under the normal output (decision 0004).
 *
 * @example
 * ```ts
 * import { JETBRAINS_TEXT_PAIRS } from "./scheme.js";
 *
 * JETBRAINS_TEXT_PAIRS.some((p) => p.fg === "TEXT.FOREGROUND"); // true
 * ```
 */
export const JETBRAINS_TEXT_PAIRS: readonly JetbrainsTextPair[] = [
  ...Object.entries(JETBRAINS_ATTRIBUTES)
    .filter(
      ([name, attribute]) =>
        !name.startsWith("CONSOLE_") && attribute.foreground !== undefined,
    )
    .map(([name, attribute]) => ({
      fg: `${name}.FOREGROUND`,
      bg:
        attribute.background === undefined
          ? "TEXT.BACKGROUND"
          : `${name}.BACKGROUND`,
    })),
  ...HIGHLIGHT_BACKGROUNDS.map((bg) => ({ fg: "TEXT.FOREGROUND", bg })),
  ...HIGHLIGHT_BACKGROUNDS.filter((bg) => !repaintsText(bg)).flatMap((bg) =>
    ROLE_ATTRIBUTES.map((name) => ({ fg: `${name}.FOREGROUND`, bg })),
  ),
  { fg: "LINE_NUMBERS_COLOR", bg: "GUTTER_BACKGROUND" },
  { fg: "LINE_NUMBER_ON_CARET_ROW_COLOR", bg: "GUTTER_BACKGROUND" },
  ...[
    "CONSOLE_NORMAL_OUTPUT",
    "CONSOLE_ERROR_OUTPUT",
    "CONSOLE_USER_INPUT",
    "CONSOLE_SYSTEM_OUTPUT",
  ].map((name) => ({ fg: `${name}.FOREGROUND`, bg: "CONSOLE_BACKGROUND_KEY" })),
  ...ANSI_SLOTS.flatMap(([slot]): JetbrainsTextPair[] =>
    (["light", "dark"] as const).map((theme) =>
      BACKGROUND_SIDE[theme].includes(slot)
        ? {
            fg: "CONSOLE_NORMAL_OUTPUT.FOREGROUND",
            bg: `${slot}.FOREGROUND`,
            themes: [theme],
          }
        : {
            fg: `${slot}.FOREGROUND`,
            bg: "CONSOLE_BACKGROUND_KEY",
            themes: [theme],
          },
    ),
  ),
];
