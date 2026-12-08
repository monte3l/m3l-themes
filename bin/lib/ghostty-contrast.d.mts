/** Types for `ghostty-contrast.mjs`, so the tests can import it from TypeScript. */

import type { Theme } from "./contrast.mjs";
import type { WorkbenchContrastResult } from "./workbench-contrast.mjs";

/** A text option and the option under it. */
export interface GhosttyTextPair {
  readonly fg: string;
  readonly bg: string;
  readonly themes?: readonly Theme[];
}

/** Parses a Ghostty theme into option (`palette.N` for a palette entry) to `#rrggbb`; throws on a line it cannot read or an option set twice. */
export declare function parseGhosttyTheme(text: string): Record<string, string>;
/** Checks every text pair in each of its themes and returns one result per pair and theme; throws when a pair cannot be checked. */
export declare function checkGhosttyContrast(
  themes: Readonly<Record<Theme, Readonly<Record<string, string>>>>,
  pairs: readonly GhosttyTextPair[],
): WorkbenchContrastResult[];
