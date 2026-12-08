/** Types for `zed-contrast.mjs`, so the tests can import it from TypeScript. */

import type { Theme } from "./contrast.mjs";
import type {
  WorkbenchContrastResult,
  WorkbenchTextPair,
} from "./workbench-contrast.mjs";

/** Parses a Zed theme family into theme to flattened colour key to hex; throws on a colour or appearance it cannot read. */
export declare function parseZedThemeFamily(
  text: string,
): Record<Theme, Record<string, string>>;
/** Checks every text pair in each of its themes and returns one result per pair and theme; throws when a pair cannot be checked. */
export declare function checkZedContrast(
  themes: Readonly<Record<Theme, Readonly<Record<string, string>>>>,
  pairs: readonly WorkbenchTextPair[],
): WorkbenchContrastResult[];
