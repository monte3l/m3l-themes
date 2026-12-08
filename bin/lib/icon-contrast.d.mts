/** Types for `icon-contrast.mjs`, so the tests can import it from TypeScript. */

import type { Theme } from "./contrast.mjs";
import type { WorkbenchContrastResult } from "./workbench-contrast.mjs";

/** The colour of every definition one colour theme kind uses; throws when one cannot be read. */
export declare function fileIconColorsOf(
  theme: unknown,
  variant: Theme,
): Record<string, string>;

/** Checks every file icon colour on every background stack at 3:1, in each theme. */
export declare function checkFileIconContrast(
  iconTheme: unknown,
  workbench: Readonly<Record<Theme, Readonly<Record<string, string>>>>,
  backgrounds: readonly (readonly [string, ...string[]])[],
): WorkbenchContrastResult[];
