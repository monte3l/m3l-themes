// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/** Types for parity.mjs, so the tests can import it from TypeScript. */

/** Text under the heading, up to the next one of its level or higher; null when it does not exist. */
export declare function section(
  markdown: string,
  heading: string,
): string | null;

/** Cells of one column of the first pipe table, header excluded. */
export declare function tableColumn(
  markdown: string,
  column: number | string,
): string[];

/** Contents of every inline code span. */
export declare function codeSpans(text: string): string[];

/** One message for each side of two sets that lacks a value of the other. */
export declare function assertSameSet(
  label: string,
  docs: Iterable<string>,
  code: Iterable<string>,
): string[];
