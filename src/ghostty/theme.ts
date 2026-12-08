/**
 * The Ghostty colour themes (tracker: M3L-207). Every colour is a VS Code
 * `terminal.*` workbench colour, so the ANSI mapping of decision 0004 has one
 * owner, `WORKBENCH_COLORS` in `../vscode/workbench-colors.ts`, and the two
 * targets cannot drift apart.
 */
import { resolveWorkbenchColor } from "../vscode/color.js";
import type { Palette } from "../vscode/palette.js";
import type { ThemeVariant } from "../vscode/theme.js";
import { WORKBENCH_COLORS } from "../vscode/workbench-colors.js";

/**
 * One line of a Ghostty theme: the Ghostty option and the VS Code workbench
 * key whose colour it takes.
 *
 * @example
 * ```ts
 * import type { GhosttyColor } from "./theme.js";
 *
 * const red: GhosttyColor = { option: "palette.1", key: "terminal.ansiRed" };
 * ```
 */
export interface GhosttyColor {
  /**
   * The Ghostty option: `palette.N` for palette entry N (written as
   * `palette = N=#rrggbb`), otherwise the option name.
   */
  readonly option: string;
  /** The `WORKBENCH_COLORS` key the colour comes from. */
  readonly key: string;
}

/**
 * Every colour a Ghostty theme sets, in file order: the 16 ANSI colours
 * (0 to 7 normal, 8 to 15 bright), then the options the Ghostty theme guide
 * lists for a custom theme.
 *
 * @example
 * ```ts
 * import { GHOSTTY_COLORS } from "./theme.js";
 *
 * GHOSTTY_COLORS.length; // 22
 * ```
 */
export const GHOSTTY_COLORS: readonly GhosttyColor[] = [
  { option: "palette.0", key: "terminal.ansiBlack" },
  { option: "palette.1", key: "terminal.ansiRed" },
  { option: "palette.2", key: "terminal.ansiGreen" },
  { option: "palette.3", key: "terminal.ansiYellow" },
  { option: "palette.4", key: "terminal.ansiBlue" },
  { option: "palette.5", key: "terminal.ansiMagenta" },
  { option: "palette.6", key: "terminal.ansiCyan" },
  { option: "palette.7", key: "terminal.ansiWhite" },
  { option: "palette.8", key: "terminal.ansiBrightBlack" },
  { option: "palette.9", key: "terminal.ansiBrightRed" },
  { option: "palette.10", key: "terminal.ansiBrightGreen" },
  { option: "palette.11", key: "terminal.ansiBrightYellow" },
  { option: "palette.12", key: "terminal.ansiBrightBlue" },
  { option: "palette.13", key: "terminal.ansiBrightMagenta" },
  { option: "palette.14", key: "terminal.ansiBrightCyan" },
  { option: "palette.15", key: "terminal.ansiBrightWhite" },
  { option: "background", key: "terminal.background" },
  { option: "foreground", key: "terminal.foreground" },
  { option: "cursor-color", key: "terminalCursor.foreground" },
  { option: "cursor-text", key: "terminalCursor.background" },
  { option: "selection-background", key: "terminal.selectionBackground" },
  { option: "selection-foreground", key: "terminal.selectionForeground" },
];

/**
 * A text colour and the colour it sits on, both as {@link GhosttyColor}
 * options, checked at 4.5:1 by `pnpm check:contrast`.
 *
 * @example
 * ```ts
 * import type { GhosttyTextPair } from "./theme.js";
 *
 * const pair: GhosttyTextPair = { fg: "palette.1", bg: "background" };
 * ```
 */
export interface GhosttyTextPair {
  /** The option of the text colour. */
  readonly fg: string;
  /** The option of the colour under it. */
  readonly bg: string;
  /** The themes the pair is checked in; absent means both. */
  readonly themes?: readonly ThemeVariant[];
}

/** The palette entries that carry text on the background in both themes. */
const TEXT_SLOTS = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14] as const;

/**
 * The text pairs of the Ghostty themes. ANSI slots on the text side are
 * checked on the background; the background-side slots of decision 0004
 * (white and bright white in light, black in dark) are checked under the
 * foreground instead.
 *
 * @example
 * ```ts
 * import { GHOSTTY_TEXT_PAIRS } from "./theme.js";
 *
 * GHOSTTY_TEXT_PAIRS.some((p) => p.fg === "cursor-text"); // true
 * ```
 */
export const GHOSTTY_TEXT_PAIRS: readonly GhosttyTextPair[] = [
  { fg: "foreground", bg: "background" },
  ...TEXT_SLOTS.map((slot) => ({ fg: `palette.${slot}`, bg: "background" })),
  { fg: "palette.0", bg: "background", themes: ["light"] },
  { fg: "foreground", bg: "palette.7", themes: ["light"] },
  { fg: "foreground", bg: "palette.15", themes: ["light"] },
  { fg: "foreground", bg: "palette.0", themes: ["dark"] },
  { fg: "palette.7", bg: "background", themes: ["dark"] },
  { fg: "palette.15", bg: "background", themes: ["dark"] },
  { fg: "selection-foreground", bg: "selection-background" },
  { fg: "cursor-text", bg: "cursor-color" },
];

/**
 * The file name, and so the Ghostty theme name, of a variant's theme.
 *
 * @example
 * ```ts
 * import { ghosttyThemeName } from "./theme.js";
 *
 * ghosttyThemeName("dark"); // "m3l-dark"
 * ```
 */
export function ghosttyThemeName(variant: ThemeVariant): string {
  return `m3l-${variant}`;
}

const OPAQUE_RE = /^#[0-9a-f]{6}$/;

/** Byte `index` (0 red, 1 green, 2 blue, 3 alpha) of `#rrggbb[aa]`. */
function byteAt(hex: string, index: number): number {
  return Number.parseInt(hex.slice(1 + 2 * index, 3 + 2 * index), 16);
}

/**
 * Composites `#rrggbbaa` over the opaque `#rrggbb` a byte at a time, as the
 * contrast gate does, because Ghostty takes only opaque colours.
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

/** The workbench colour of `key`, or an error naming the Ghostty option. */
function workbenchColor(
  option: string,
  key: string,
  palette: Palette,
  variant: ThemeVariant,
): string {
  const entry = Object.hasOwn(WORKBENCH_COLORS, key)
    ? WORKBENCH_COLORS[key]
    : undefined;
  if (entry === undefined) {
    throw new Error(
      `Ghostty option ${option} reads workbench colour ${key}, which is not in WORKBENCH_COLORS`,
    );
  }
  return resolveWorkbenchColor(key, entry, palette, variant);
}

/**
 * Builds the Ghostty theme file for `variant`: a comment header, then one
 * line per {@link GHOSTTY_COLORS} entry, with a trailing newline. A
 * translucent colour is composited over the theme's background, because
 * Ghostty reads only `#rrggbb`.
 *
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns the theme file's text.
 * @throws Error naming the option when its workbench key is missing or its
 *   background is translucent; errors from `resolveWorkbenchColor` propagate.
 *
 * @example
 * ```ts
 * import { buildGhosttyTheme } from "./theme.js";
 * import { paletteFromTokens } from "../vscode/palette.js";
 *
 * const text = buildGhosttyTheme(
 *   paletteFromTokens(resolver.apply({ theme: "dark" })),
 *   "dark",
 * );
 * ```
 */
export function buildGhosttyTheme(
  palette: Palette,
  variant: ThemeVariant,
): string {
  const background = workbenchColor(
    "background",
    "terminal.background",
    palette,
    variant,
  );
  if (!OPAQUE_RE.test(background)) {
    throw new Error(
      `Ghostty option background is ${background}; it must be opaque`,
    );
  }
  const lines = [
    `# ${ghosttyThemeName(variant)}: the m3l ${variant} theme for Ghostty.`,
    "# Generated by m3l-themes from the m3l-design tokens. Do not edit.",
  ];
  for (const { option, key } of GHOSTTY_COLORS) {
    const raw = workbenchColor(option, key, palette, variant);
    const hex = OPAQUE_RE.test(raw) ? raw : compositeOver(raw, background);
    const slot = /^palette\.(\d+)$/.exec(option)?.[1];
    lines.push(
      slot === undefined ? `${option} = ${hex}` : `palette = ${slot}=${hex}`,
    );
  }
  return `${lines.join("\n")}\n`;
}
