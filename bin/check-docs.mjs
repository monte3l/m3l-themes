#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * The repository's docs-versus-code check, one exit code for all of it:
 *
 *   node bin/check-docs.mjs
 *
 * - every parity module in PARITY. Each default-exports a function
 *   `({ root, config }) => string[]` (or a promise of one) that returns one
 *   message per drift between the documentation and the code;
 * - the vendored design copy matches design/SHA256SUMS, byte for byte, and no
 *   file under design/source/ is missing from it.
 *
 * The docs kit's `build.mjs --check` used to run these modules, through the
 * `parity` key of docs.config.mjs. This repository no longer publishes a docs
 * site, so this runner took that job over (tracker: M3L-298). It is a step of
 * `pnpm verify` (bin/lib/verify-steps.packs.json, group `lint`). It reads the
 * repository and writes nothing. Exit codes: 0 clean, 1 a drift (each printed
 * on its own line).
 */
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { shaSumsProblems } from "../design/source/docs-kit/lib/checks.mjs";

/** The parity modules, in the order they print. */
export const PARITY = ["bin/doc-parity.mjs"];

/**
 * @param {{ root?: string, config?: object }} [options]
 * @returns {Promise<string[]>} the problems, each prefixed with its module, empty when clean
 */
export async function checkDocs({
  root = path.resolve(import.meta.dirname, ".."),
  config = {},
} = {}) {
  const problems = [];
  for (const rel of PARITY) {
    const module = await import(pathToFileURL(path.join(root, rel)).href);
    if (typeof module.default !== "function") {
      problems.push(
        `${rel}: a parity module must default-export a function ({ root, config }) => string[]`,
      );
      continue;
    }
    const found = await module.default({ root, config });
    problems.push(...found.map((message) => `${rel}: ${message}`));
  }
  const design = path.join(root, "design");
  if (existsSync(path.join(design, "SHA256SUMS"))) {
    problems.push(...(await shaSumsProblems(design)));
  }
  return problems;
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const problems = await checkDocs();
  if (problems.length === 0) {
    console.log(
      `check-docs: ok (${PARITY.length} parity module(s), design/SHA256SUMS)`,
    );
  } else {
    for (const problem of problems) console.error(`check-docs: ${problem}`);
    process.exitCode = 1;
  }
}
