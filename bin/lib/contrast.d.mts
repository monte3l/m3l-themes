/** Types for `contrast.mjs`, so the tests can import it from TypeScript. */

/** A resolved DTCG colour value. */
export interface ColorValue {
  colorSpace: string;
  components: number[];
  hex: string;
  alpha?: number;
}

/** A resolved colour token. */
export interface ColorToken {
  $value: ColorValue;
  $description?: string;
}

type Tokens<K extends string> = Record<K, ColorToken>;

/** One theme's resolved token tree, typed only as far as the gate reads it. */
export interface ResolvedTheme {
  color: {
    surface: Tokens<
      "default" | "subtle" | "sunken" | "raised" | "hover" | "selected" | "code"
    >;
    text: Tokens<"primary" | "secondary" | "tertiary">;
    [group: string]: unknown;
  };
  [group: string]: unknown;
}

export type Theme = "light" | "dark";

export type SyntaxRole =
  | "foreground"
  | "punctuation"
  | "comment"
  | "keyword"
  | "type"
  | "function"
  | "string"
  | "constant"
  | "invalid";

/** One role on one surface in one theme. */
export interface ContrastResult {
  theme: Theme;
  role: SyntaxRole;
  token: string;
  surface: string;
  fg: string;
  bg: string;
  ratio: number;
  pass: boolean;
}

export declare const TEXT_FLOOR: number;
/** The WCAG 2.2 AA floor for icons and other UI graphics, 3. */
export declare const ICON_FLOOR: number;
export declare const SYNTAX_ROLES: Readonly<
  Record<SyntaxRole, string | Readonly<Record<Theme, string>>>
>;
export declare const SURFACES: readonly string[];
export declare function relativeLuminance(hex: string): number;
export declare function contrastRatio(hexA: string, hexB: string): number;
export declare function loadThemes(
  dtcgDir: string,
): Promise<Record<Theme, ResolvedTheme>>;
export declare function checkSyntaxContrast(
  themes: Record<Theme, ResolvedTheme>,
): ContrastResult[];
