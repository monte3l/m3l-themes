/** Types for `workbench-contrast.mjs`, so the tests can import it from TypeScript. */

import type { Theme } from "./contrast.mjs";

/** A text colour and its background stack, bottom (opaque) layer first. */
export interface WorkbenchTextPair {
  readonly fg: string;
  readonly bg: readonly [string, ...string[]];
  readonly themes?: readonly Theme[];
}

/** One text pair in one theme. */
export interface WorkbenchContrastResult {
  theme: Theme;
  /** The workbench key of the text colour. */
  fg: string;
  /** The workbench keys of the background stack, joined with ` + `. */
  bg: string;
  /** The opaque text colour a reader sees. */
  fgHex: string;
  /** The opaque background colour a reader sees. */
  bgHex: string;
  ratio: number;
  pass: boolean;
}

/** Composites `fg` (`#rrggbb[aa]`) over the opaque `bg` and returns the opaque `#rrggbb` a reader sees. */
export declare function compositeOver(fg: string, bg: string): string;
/** Checks every text pair in each of its themes at `floor` (default 4.5) and returns one result per pair and theme; throws when a pair cannot be checked. */
export declare function checkWorkbenchContrast(
  themes: Readonly<Record<Theme, Readonly<Record<string, string>>>>,
  pairs: readonly WorkbenchTextPair[],
  floor?: number,
): WorkbenchContrastResult[];
