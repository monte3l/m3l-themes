/**
 * Builds VS Code colour theme documents from an m3l {@link Palette}.
 */
import { resolveWorkbenchColor } from "./color.js";
import type { Palette } from "./palette.js";
import {
  SEMANTIC_TOKEN_ROLES,
  SYNTAX_ROLE_NAMES,
  TEXTMATE_SCOPES,
  syntaxColors,
} from "./syntax.js";
import { WORKBENCH_COLORS } from "./workbench-colors.js";

/**
 * The theme variants generated, in build order.
 *
 * @example
 * ```ts
 * import { THEME_VARIANTS } from "./theme.js";
 *
 * for (const variant of THEME_VARIANTS) console.log(variant); // "light", "dark"
 * ```
 */
export const THEME_VARIANTS: readonly ["light", "dark"] = ["light", "dark"];

/**
 * One of {@link THEME_VARIANTS}.
 *
 * @example
 * ```ts
 * import type { ThemeVariant } from "./theme.js";
 *
 * const variant: ThemeVariant = "dark";
 * ```
 */
export type ThemeVariant = (typeof THEME_VARIANTS)[number];

/**
 * One TextMate syntax rule in a VS Code colour theme.
 *
 * @example
 * ```ts
 * import type { TokenColor } from "./theme.js";
 *
 * const rule: TokenColor = {
 *   scope: "entity.name.function",
 *   settings: { foreground: "#065da0" },
 * };
 * ```
 */
export interface TokenColor {
  /** Human-readable rule label. */
  name?: string;
  /** TextMate scope selector(s) the rule applies to. */
  scope: string | string[];
  /** Styling applied to matching scopes. */
  settings: { foreground?: string; fontStyle?: string };
}

/**
 * A VS Code colour theme document, as written to `m3l-<variant>.json`.
 *
 * @example
 * ```ts
 * import type { VscodeColorTheme } from "./theme.js";
 *
 * const theme: VscodeColorTheme = {
 *   $schema: "vscode://schemas/color-theme",
 *   name: "M3L Dark",
 *   type: "dark",
 *   semanticHighlighting: true,
 *   colors: {},
 *   tokenColors: [],
 *   semanticTokenColors: {},
 * };
 * ```
 */
export interface VscodeColorTheme {
  /** The VS Code colour-theme schema id. */
  $schema: "vscode://schemas/color-theme";
  /** Display name, see {@link themeName}. */
  name: string;
  /** Whether VS Code treats the theme as light or dark. */
  type: ThemeVariant;
  /** Turns on semantic highlighting for languages that provide it. */
  semanticHighlighting: true;
  /** Workbench colour key to colour string. */
  colors: Record<string, string>;
  /** Syntax highlighting rules. */
  tokenColors: TokenColor[];
  /** Semantic token type to colour string. */
  semanticTokenColors: Record<string, string>;
}

/**
 * The display name of a variant's theme.
 *
 * @example
 * ```ts
 * import { themeName } from "./theme.js";
 *
 * themeName("light"); // "M3L Light"
 * ```
 */
export function themeName(variant: ThemeVariant): string {
  switch (variant) {
    case "light":
      return "M3L Light";
    case "dark":
      return "M3L Dark";
    default: {
      const unhandled: never = variant;
      throw new Error(`unhandled theme variant ${String(unhandled)}`);
    }
  }
}

/**
 * The file name a variant's theme is written to; matches the paths in
 * `vscode/extension.json` `contributes.themes`.
 *
 * @example
 * ```ts
 * import { themeFileName } from "./theme.js";
 *
 * themeFileName("dark"); // "m3l-dark.json"
 * ```
 */
export function themeFileName(variant: ThemeVariant): string {
  return `m3l-${variant}.json`;
}

/**
 * Builds a VS Code colour theme for `variant`, filling every
 * {@link WORKBENCH_COLORS} key from `palette`, and colouring every syntax
 * role's TextMate scopes and semantic token types (see `./syntax.ts`).
 *
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns the theme document, with one `tokenColors` rule per syntax role
 *   and no font styles.
 * @throws Error naming the VS Code key and the token id when a workbench
 *   token is not an own key of `palette` (see {@link resolveWorkbenchColor}),
 *   or naming the syntax role and the token id when a syntax token is not.
 *
 * @example
 * ```ts
 * import { buildVscodeTheme } from "./theme.js";
 * import { paletteFromTokens } from "./palette.js";
 *
 * const theme = buildVscodeTheme(
 *   paletteFromTokens(resolver.apply({ theme: "light" })),
 *   "light",
 * );
 * ```
 */
export function buildVscodeTheme(
  palette: Palette,
  variant: ThemeVariant,
): VscodeColorTheme {
  const colors: Record<string, string> = {};
  for (const [key, entry] of Object.entries(WORKBENCH_COLORS)) {
    colors[key] = resolveWorkbenchColor(key, entry, palette, variant);
  }
  const roleColors = syntaxColors(palette, variant);
  const tokenColors: TokenColor[] = SYNTAX_ROLE_NAMES.map((role) => ({
    name: role,
    scope: [...TEXTMATE_SCOPES[role]],
    settings: { foreground: roleColors[role] },
  }));
  const semanticTokenColors: Record<string, string> = {};
  for (const [tokenType, role] of Object.entries(SEMANTIC_TOKEN_ROLES)) {
    semanticTokenColors[tokenType] = roleColors[role];
  }
  return {
    $schema: "vscode://schemas/color-theme",
    name: themeName(variant),
    type: variant,
    semanticHighlighting: true,
    colors,
    tokenColors,
    semanticTokenColors,
  };
}
