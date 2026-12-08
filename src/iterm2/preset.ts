/**
 * Builds iTerm2 colour presets (`.itermcolors`) from the colours of a built
 * VS Code theme (tracker: M3L-208). The terminal colours, the ANSI palette of
 * decision 0004 included, are resolved once for VS Code, so iTerm2 reads the
 * same values instead of mapping the tokens a second time.
 */
import type { ThemeVariant } from "../vscode/theme.js";

/**
 * Every colour an m3l iTerm2 preset sets, and the VS Code workbench key it is
 * read from, in the order iTerm2 numbers the ANSI slots.
 *
 * @example
 * ```ts
 * import { ITERM2_COLORS } from "./preset.js";
 *
 * ITERM2_COLORS["Ansi 6 Color"]; // "terminal.ansiCyan"
 * ```
 */
export const ITERM2_COLORS: Readonly<Record<string, string>> = {
  "Ansi 0 Color": "terminal.ansiBlack",
  "Ansi 1 Color": "terminal.ansiRed",
  "Ansi 2 Color": "terminal.ansiGreen",
  "Ansi 3 Color": "terminal.ansiYellow",
  "Ansi 4 Color": "terminal.ansiBlue",
  "Ansi 5 Color": "terminal.ansiMagenta",
  "Ansi 6 Color": "terminal.ansiCyan",
  "Ansi 7 Color": "terminal.ansiWhite",
  "Ansi 8 Color": "terminal.ansiBrightBlack",
  "Ansi 9 Color": "terminal.ansiBrightRed",
  "Ansi 10 Color": "terminal.ansiBrightGreen",
  "Ansi 11 Color": "terminal.ansiBrightYellow",
  "Ansi 12 Color": "terminal.ansiBrightBlue",
  "Ansi 13 Color": "terminal.ansiBrightMagenta",
  "Ansi 14 Color": "terminal.ansiBrightCyan",
  "Ansi 15 Color": "terminal.ansiBrightWhite",
  "Background Color": "terminal.background",
  "Foreground Color": "terminal.foreground",
  "Bold Color": "terminal.foreground",
  "Cursor Color": "terminalCursor.foreground",
  "Cursor Text Color": "terminalCursor.background",
  "Selection Color": "terminal.selectionBackground",
  "Selected Text Color": "terminal.selectionForeground",
  "Link Color": "textLink.foreground",
};

/**
 * A text colour and the colour it sits on, both iTerm2 preset keys, checked
 * at 4.5:1.
 *
 * @example
 * ```ts
 * import type { ItermTextPair } from "./preset.js";
 *
 * const pair: ItermTextPair = { fg: "Ansi 1 Color", bg: "Background Color" };
 * ```
 */
export interface ItermTextPair {
  /** The preset key of the text colour. */
  readonly fg: string;
  /** The preset key of the colour under it. */
  readonly bg: string;
  /** The themes the pair is checked in; absent means both. */
  readonly themes?: readonly ThemeVariant[];
}

/** The ANSI slots that sit on the background side in a theme (decision 0004). */
const BACKGROUND_SIDE: Readonly<Record<ThemeVariant, readonly string[]>> = {
  light: ["Ansi 7 Color", "Ansi 15 Color"],
  dark: ["Ansi 0 Color"],
};

/** The ANSI slot keys, `Ansi 0 Color` to `Ansi 15 Color`. */
const ANSI_KEYS = Array.from({ length: 16 }, (_, n) => `Ansi ${n} Color`);

/**
 * The text pairs every preset must pass at 4.5:1. An ANSI slot on the text
 * side is checked on the background; one on the background side is checked
 * under the foreground (decision 0004). The cursor, selection and link
 * colours are checked with the text drawn on or next to them.
 *
 * @example
 * ```ts
 * import { ITERM2_TEXT_PAIRS } from "./preset.js";
 *
 * ITERM2_TEXT_PAIRS.length; // 37
 * ```
 */
export const ITERM2_TEXT_PAIRS: readonly ItermTextPair[] = [
  ...ANSI_KEYS.flatMap((key): ItermTextPair[] =>
    (["light", "dark"] as const).map((theme) =>
      BACKGROUND_SIDE[theme].includes(key)
        ? { fg: "Foreground Color", bg: key, themes: [theme] }
        : { fg: key, bg: "Background Color", themes: [theme] },
    ),
  ),
  { fg: "Foreground Color", bg: "Background Color" },
  { fg: "Bold Color", bg: "Background Color" },
  { fg: "Cursor Text Color", bg: "Cursor Color" },
  { fg: "Selected Text Color", bg: "Selection Color" },
  { fg: "Link Color", bg: "Background Color" },
];

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i;

/** A colour as byte channels and a byte alpha. */
interface Bytes {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/** Parses `#rrggbb[aa]`, or throws a TypeError naming the preset key. */
function parseHex(key: string, source: string, value: string): Bytes {
  const match = HEX_RE.exec(value);
  if (match === null) {
    throw new TypeError(
      `iTerm2 colour ${key} reads VS Code colour ${source}, whose value ${JSON.stringify(value)} is not #rrggbb or #rrggbbaa`,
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

/**
 * Builds one iTerm2 preset from a VS Code theme's workbench colours. iTerm2
 * draws every preset colour opaque, so a translucent colour (the selection)
 * is composited over the terminal background, the way the VS Code contrast
 * gate composites it.
 *
 * @param colors - workbench key to `#rrggbb[aa]`, as `buildVscodeTheme`
 *   returns them in `colors`.
 * @returns every {@link ITERM2_COLORS} key mapped to a lowercase opaque
 *   `#rrggbb`, in table order.
 * @throws Error naming the iTerm2 key when its VS Code colour is missing, or
 *   when the terminal background is translucent.
 * @throws TypeError naming the iTerm2 key when a colour is not `#rrggbb` or
 *   `#rrggbbaa`.
 *
 * @example
 * ```ts
 * import { buildItermPreset } from "./preset.js";
 * import { buildVscodeTheme } from "../vscode/theme.js";
 *
 * const preset = buildItermPreset(buildVscodeTheme(palette, "dark").colors);
 * preset["Background Color"]; // "#120e10"
 * ```
 */
export function buildItermPreset(
  colors: Readonly<Record<string, string>>,
): Record<string, string> {
  const read = (key: string, source: string): Bytes => {
    const value = Object.hasOwn(colors, source) ? colors[source] : undefined;
    if (typeof value !== "string") {
      throw new Error(
        `iTerm2 colour ${key} reads VS Code colour ${source}, which is not in the theme`,
      );
    }
    return parseHex(key, source, value);
  };
  const background = read("Background Color", "terminal.background");
  if (background.a !== 255) {
    throw new Error(
      "iTerm2 colour Background Color must be opaque, but terminal.background is translucent",
    );
  }
  const preset: Record<string, string> = {};
  for (const [key, source] of Object.entries(ITERM2_COLORS)) {
    const { r, g, b, a } = read(key, source);
    const alpha = a / 255;
    const over = (f: number, under: number): string =>
      byteHex(Math.round(alpha * f + (1 - alpha) * under));
    preset[key] =
      `#${over(r, background.r)}${over(g, background.g)}${over(b, background.b)}`;
  }
  return preset;
}

/** A byte as an iTerm2 colour component: a float in `[0, 1]`, six decimals at most. */
function component(hexPair: string): string {
  return String(Number((Number.parseInt(hexPair, 16) / 255).toFixed(6)));
}

/** Escapes the XML special characters in a plist key. */
function xmlText(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/**
 * Renders a preset as the XML property list iTerm2 imports, with the keys
 * sorted the way iTerm2 exports them, sRGB components, tab indentation and a
 * trailing newline.
 *
 * @param preset - iTerm2 key to opaque `#rrggbb`, see {@link buildItermPreset}.
 * @returns the `.itermcolors` file contents.
 * @throws TypeError naming the key when a value is not an opaque `#rrggbb`.
 *
 * @example
 * ```ts
 * import { renderItermColors } from "./preset.js";
 *
 * renderItermColors({ "Background Color": "#120e10" }).startsWith("<?xml"); // true
 * ```
 */
export function renderItermColors(
  preset: Readonly<Record<string, string>>,
): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    "<dict>",
  ];
  for (const key of Object.keys(preset).sort()) {
    const value = preset[key] ?? "";
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
    if (match === null) {
      throw new TypeError(
        `iTerm2 colour ${key} is ${JSON.stringify(value)}, not an opaque #rrggbb`,
      );
    }
    const [, r = "", g = "", b = ""] = match;
    lines.push(
      `\t<key>${xmlText(key)}</key>`,
      "\t<dict>",
      "\t\t<key>Alpha Component</key>",
      "\t\t<real>1</real>",
      "\t\t<key>Blue Component</key>",
      `\t\t<real>${component(b)}</real>`,
      "\t\t<key>Color Space</key>",
      "\t\t<string>sRGB</string>",
      "\t\t<key>Green Component</key>",
      `\t\t<real>${component(g)}</real>`,
      "\t\t<key>Red Component</key>",
      `\t\t<real>${component(r)}</real>`,
      "\t</dict>",
    );
  }
  lines.push("</dict>", "</plist>", "");
  return lines.join("\n");
}

/**
 * The file name a variant's preset is written to, in `dist/themes/iterm2/`
 * and in the committed `iterm2/` folder.
 *
 * @example
 * ```ts
 * import { itermPresetFileName } from "./preset.js";
 *
 * itermPresetFileName("dark"); // "m3l-dark.itermcolors"
 * ```
 */
export function itermPresetFileName(variant: ThemeVariant): string {
  return `m3l-${variant}.itermcolors`;
}
