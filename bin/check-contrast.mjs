#!/usr/bin/env node
/**
 * The contrast gate (tracker: M3L-52): fails when a syntax colour drops
 * below 4.5:1 on any surface, in either theme. The pairs and the floor are
 * in `lib/contrast.mjs`.
 *
 * Usage: `node bin/check-contrast.mjs [dtcg-dir]`. The directory defaults to
 * the vendored `design/source/dtcg`; a test passes another one.
 *
 * Exit codes: 0 every pair passes, 1 at least one pair is below the floor,
 * 2 the tokens could not be read or a role's token is missing.
 */
import path from "node:path";
import process from "node:process";
import {
  checkSyntaxContrast,
  loadThemes,
  TEXT_FLOOR,
} from "./lib/contrast.mjs";
import { repoRoot } from "./lib/report.mjs";

const dtcgDir =
  process.argv[2] ?? path.join(repoRoot(), "design", "source", "dtcg");

let results;
try {
  results = checkSyntaxContrast(await loadThemes(dtcgDir));
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`cannot check contrast: ${reason}\n`);
  process.exit(2);
}

const line = (r) =>
  `${r.theme.padEnd(5)} ${r.role.padEnd(11)} on ${r.surface}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)}:1`;

const failures = results.filter((r) => !r.pass);
if (failures.length > 0) {
  process.stderr.write(
    `${failures.length} of ${results.length} pairs are below ${TEXT_FLOOR}:1\n`,
  );
  for (const failure of failures) process.stderr.write(`  ${line(failure)}\n`);
  process.exit(1);
}

process.stdout.write(
  `ok: all ${results.length} pairs reach ${TEXT_FLOOR}:1. Tightest per theme:\n`,
);
for (const theme of new Set(results.map((r) => r.theme))) {
  const tightest = results
    .filter((r) => r.theme === theme)
    .reduce((a, b) => (b.ratio < a.ratio ? b : a));
  process.stdout.write(`  ${line(tightest)}\n`);
}
