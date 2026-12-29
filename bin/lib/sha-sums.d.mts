// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/** Types for sha-sums.mjs, so the tests can import it from TypeScript. */

/** One message per file that differs from, or is missing from, `SHA256SUMS`. */
export declare function shaSumsProblems(
  designDirAbs: string,
): Promise<string[]>;
