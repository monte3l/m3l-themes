// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

/**
 * Checks the vendored design copy against its `SHA256SUMS`, for
 * `bin/check-docs.mjs`.
 *
 * Copied from the m3l-design docs kit (`source/docs-kit/lib/checks.mjs`),
 * which is deprecated (tracker: M3L-299), so the check does not depend on the
 * files it verifies (tracker: M3L-416).
 */
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

/**
 * Parses a `SHA256SUMS` file (`<hex>  <path>` per line, as `sha256sum` writes).
 *
 * @param {string} text
 * @returns {Map<string, string>} path to lowercase hex digest
 */
function parseSums(text) {
  const sums = new Map();
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const match = /^([0-9a-fA-F]{64}) [ *](.+)$/.exec(line);
    if (!match)
      throw new Error(`SHA256SUMS: cannot parse line "${line.slice(0, 80)}"`);
    sums.set(match[2], match[1].toLowerCase());
  }
  return sums;
}

async function listFiles(dir, rel = "") {
  const out = [];
  for (const entry of await readdir(path.join(dir, rel), {
    withFileTypes: true,
  })) {
    const next = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await listFiles(dir, next)));
    else out.push(next);
  }
  return out;
}

/**
 * Verifies `SHA256SUMS` in `designDir` byte for byte, and that no file under
 * `source/` is missing from it. This is the in-process equivalent of
 * `sha256sum -c`, so the docs check does not depend on the host's coreutils.
 *
 * @param {string} designDirAbs
 * @returns {Promise<string[]>}
 */
export async function shaSumsProblems(designDirAbs) {
  const problems = [];
  let sums;
  try {
    sums = parseSums(
      await readFile(path.join(designDirAbs, "SHA256SUMS"), "utf8"),
    );
  } catch (error) {
    return [`design: cannot read SHA256SUMS: ${error.message}`];
  }
  for (const [file, digest] of sums) {
    let bytes;
    try {
      bytes = await readFile(path.join(designDirAbs, file));
    } catch {
      problems.push(`design: SHA256SUMS lists ${file}, which does not exist`);
      continue;
    }
    if (createHash("sha256").update(bytes).digest("hex") !== digest) {
      problems.push(
        `design: ${file} does not match SHA256SUMS (hand-edited? re-sync with sync-design.sh)`,
      );
    }
  }
  let onDisk;
  try {
    onDisk = await listFiles(designDirAbs, "source");
  } catch {
    problems.push("design: source/ is missing");
    return problems;
  }
  for (const file of onDisk) {
    if (!sums.has(file))
      problems.push(`design: ${file} is not listed in SHA256SUMS`);
  }
  return problems;
}
