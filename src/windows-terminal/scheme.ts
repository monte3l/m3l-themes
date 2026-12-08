/**
 * The Windows Terminal colour schemes (tracker: M3L-209). Every colour is a
 * VS Code `terminal.*` workbench colour, so the ANSI mapping of decision 0004
 * has one owner, `WORKBENCH_COLORS` in `../vscode/workbench-colors.ts`, and
 * the two targets cannot drift apart.
 */
import { resolveWorkbenchColor } from "../vscode/color.js";
import type { Palette } from "../vscode/palette.js";
import { themeName, type ThemeVariant } from "../vscode/theme.js";
import { WORKBENCH_COLORS, type TextPair } from "../vscode/workbench-colors.js";

/**
 * A colour property of a Windows Terminal scheme object.
 *
 * @example
 * ```ts
 * import type { WindowsTerminalProperty } from "./scheme.js";
 *
 * const property: WindowsTerminalProperty = "brightPurple";
 * ```
 */
export type WindowsTerminalProperty =
  | "background"
  | "foreground"
  | "cursorColor"
  | "selectionBackground"
  | "black"
  | "red"
  | "green"
  | "yellow"
  | "blue"
  | "purple"
  | "cyan"
  | "white"
  | "brightBlack"
  | "brightRed"
  | "brightGreen"
  | "brightYellow"
  | "brightBlue"
  | "brightPurple"
  | "brightCyan"
  | "brightWhite";

/**
 * One colour of a Windows Terminal scheme: the scheme property and the
 * VS Code workbench key whose colour it takes.
 *
 * @example
 * ```ts
 * import type { WindowsTerminalColor } from "./scheme.js";
 *
 * const red: WindowsTerminalColor = { property: "red", key: "terminal.ansiRed" };
 * ```
 */
export interface WindowsTerminalColor {
  /** The scheme property. */
  readonly property: WindowsTerminalProperty;
  /** The `WORKBENCH_COLORS` key the colour comes from. */
  readonly key: string;
}

/**
 * Every colour a Windows Terminal scheme sets, in output order: the
 * background, foreground, cursor and selection colours, then the 16 ANSI
 * colours (8 normal, 8 bright).
 *
 * @example
 * ```ts
 * import { WINDOWS_TERMINAL_COLORS } from "./scheme.js";
 *
 * WINDOWS_TERMINAL_COLORS.length; // 20
 * ```
 */
export const WINDOWS_TERMINAL_COLORS: readonly WindowsTerminalColor[] = [
  { property: "background", key: "terminal.background" },
  { property: "foreground", key: "terminal.foreground" },
  { property: "cursorColor", key: "terminalCursor.foreground" },
  { property: "selectionBackground", key: "terminal.selectionBackground" },
  { property: "black", key: "terminal.ansiBlack" },
  { property: "red", key: "terminal.ansiRed" },
  { property: "green", key: "terminal.ansiGreen" },
  { property: "yellow", key: "terminal.ansiYellow" },
  { property: "blue", key: "terminal.ansiBlue" },
  { property: "purple", key: "terminal.ansiMagenta" },
  { property: "cyan", key: "terminal.ansiCyan" },
  { property: "white", key: "terminal.ansiWhite" },
  { property: "brightBlack", key: "terminal.ansiBrightBlack" },
  { property: "brightRed", key: "terminal.ansiBrightRed" },
  { property: "brightGreen", key: "terminal.ansiBrightGreen" },
  { property: "brightYellow", key: "terminal.ansiBrightYellow" },
  { property: "brightBlue", key: "terminal.ansiBrightBlue" },
  { property: "brightPurple", key: "terminal.ansiBrightMagenta" },
  { property: "brightCyan", key: "terminal.ansiBrightCyan" },
  { property: "brightWhite", key: "terminal.ansiBrightWhite" },
];

/**
 * A Windows Terminal scheme object: its name, then every
 * {@link WindowsTerminalProperty} as an opaque `#rrggbb`.
 *
 * @example
 * ```ts
 * import type { WindowsTerminalScheme } from "./scheme.js";
 *
 * const describe = (scheme: WindowsTerminalScheme): string =>
 *   `${scheme.name}: ${scheme.background}`;
 * ```
 */
export type WindowsTerminalScheme = { readonly name: string } & Readonly<
  Record<WindowsTerminalProperty, string>
>;

/** The ANSI properties that carry text on the background in both themes. */
const TEXT_SLOTS: readonly WindowsTerminalProperty[] = [
  "red",
  "green",
  "yellow",
  "blue",
  "purple",
  "cyan",
  "brightBlack",
  "brightRed",
  "brightGreen",
  "brightYellow",
  "brightBlue",
  "brightPurple",
  "brightCyan",
];

/**
 * The text pairs of the Windows Terminal schemes, checked at 4.5:1 by
 * `pnpm check:contrast`. Here `fg` and `bg` name scheme properties, not
 * workbench keys, and every `bg` has one element. ANSI slots on the text side
 * are checked on the background; the background-side slots of decision 0004
 * (white and bright white in light, black in dark) are checked under the
 * foreground instead. A scheme has no selection foreground, so selected text
 * keeps the foreground colour, and it has no cursor text colour, so there is
 * no cursor pair.
 *
 * @example
 * ```ts
 * import { WINDOWS_TERMINAL_TEXT_PAIRS } from "./scheme.js";
 *
 * WINDOWS_TERMINAL_TEXT_PAIRS.some((p) => p.bg[0] === "selectionBackground"); // true
 * ```
 */
export const WINDOWS_TERMINAL_TEXT_PAIRS: readonly TextPair[] = [
  { fg: "foreground", bg: ["background"] },
  ...TEXT_SLOTS.map((slot): TextPair => ({ fg: slot, bg: ["background"] })),
  { fg: "black", bg: ["background"], themes: ["light"] },
  { fg: "foreground", bg: ["white"], themes: ["light"] },
  { fg: "foreground", bg: ["brightWhite"], themes: ["light"] },
  { fg: "foreground", bg: ["black"], themes: ["dark"] },
  { fg: "white", bg: ["background"], themes: ["dark"] },
  { fg: "brightWhite", bg: ["background"], themes: ["dark"] },
  { fg: "foreground", bg: ["selectionBackground"] },
];

/**
 * The scheme name of a variant, the same as the VS Code theme name.
 *
 * @example
 * ```ts
 * import { windowsTerminalSchemeName } from "./scheme.js";
 *
 * windowsTerminalSchemeName("dark"); // "M3L Dark"
 * ```
 */
export function windowsTerminalSchemeName(variant: ThemeVariant): string {
  return themeName(variant);
}

const OPAQUE_RE = /^#[0-9a-f]{6}$/;

/** Byte `index` (0 red, 1 green, 2 blue, 3 alpha) of `#rrggbb[aa]`. */
function byteAt(hex: string, index: number): number {
  return Number.parseInt(hex.slice(1 + 2 * index, 3 + 2 * index), 16);
}

/**
 * Composites `#rrggbbaa` over the opaque `#rrggbb` a byte at a time, as the
 * contrast gate does, because a scheme takes only opaque colours.
 */
function compositeOver(top: string, bottom: string): string {
  const alpha = byteAt(top, 3) / 255;
  let hex = "#";
  for (const index of [0, 1, 2]) {
    const channel =
      alpha * byteAt(top, index) + (1 - alpha) * byteAt(bottom, index);
    hex += Math.round(channel).toString(16).padStart(2, "0");
  }
  return hex;
}

/** The workbench colour of `key`, or an error naming the scheme property. */
function workbenchColor(
  property: WindowsTerminalProperty,
  key: string,
  palette: Palette,
  variant: ThemeVariant,
): string {
  const entry = Object.hasOwn(WORKBENCH_COLORS, key)
    ? WORKBENCH_COLORS[key]
    : undefined;
  if (entry === undefined) {
    throw new Error(
      `Windows Terminal property ${property} reads workbench colour ${key}, which is not in WORKBENCH_COLORS`,
    );
  }
  return resolveWorkbenchColor(key, entry, palette, variant);
}

/**
 * Builds the Windows Terminal scheme for `variant`: `name` first, then one
 * property per {@link WINDOWS_TERMINAL_COLORS} entry, in that order. A
 * translucent colour is composited over the scheme's background, because a
 * scheme reads only `#rgb` or `#rrggbb`.
 *
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns the scheme object.
 * @throws Error naming the property when its workbench key is missing or the
 *   background is translucent; errors from `resolveWorkbenchColor` propagate.
 *
 * @example
 * ```ts
 * import { buildWindowsTerminalScheme } from "./scheme.js";
 * import { paletteFromTokens } from "../vscode/palette.js";
 *
 * const scheme = buildWindowsTerminalScheme(
 *   paletteFromTokens(resolver.apply({ theme: "dark" })),
 *   "dark",
 * );
 * ```
 */
export function buildWindowsTerminalScheme(
  palette: Palette,
  variant: ThemeVariant,
): WindowsTerminalScheme {
  const background = workbenchColor(
    "background",
    "terminal.background",
    palette,
    variant,
  );
  if (!OPAQUE_RE.test(background)) {
    throw new Error(
      `Windows Terminal property background is ${background}; it must be opaque`,
    );
  }
  const colors = new Map<WindowsTerminalProperty, string>();
  for (const { property, key } of WINDOWS_TERMINAL_COLORS) {
    const raw = workbenchColor(property, key, palette, variant);
    colors.set(
      property,
      OPAQUE_RE.test(raw) ? raw : compositeOver(raw, background),
    );
  }
  const scheme: Record<string, string> = {
    name: windowsTerminalSchemeName(variant),
    ...Object.fromEntries(colors),
  };
  // Safe: WINDOWS_TERMINAL_COLORS lists every WindowsTerminalProperty, and
  // the loop above set each one, so the record has every scheme property.
  return scheme as WindowsTerminalScheme;
}

/**
 * Builds a Windows Terminal JSON fragment extension holding `schemes`: the
 * object `{ "schemes": [...] }` as two-space JSON with a trailing newline.
 *
 * @param schemes - the schemes, in the order the fragment lists them.
 * @returns the fragment file's text.
 *
 * @example
 * ```ts
 * import { buildWindowsTerminalFragment } from "./scheme.js";
 *
 * const text = buildWindowsTerminalFragment([light, dark]);
 * ```
 */
export function buildWindowsTerminalFragment(
  schemes: readonly WindowsTerminalScheme[],
): string {
  return `${JSON.stringify({ schemes }, null, 2)}\n`;
}
