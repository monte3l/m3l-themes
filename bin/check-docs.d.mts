// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/** Types for check-docs.mjs, so the tests can import it from TypeScript. */

/** The parity modules, in the order they print. */
export declare const PARITY: string[];

/** Runs every parity module and the design copy check; empty when clean. */
export declare function checkDocs(options?: {
  root?: string;
  config?: object;
}): Promise<string[]>;
