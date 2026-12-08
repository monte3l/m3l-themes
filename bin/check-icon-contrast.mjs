#!/usr/bin/env node
/**
 * The icon half of the contrast gate (decision 0006, tracker: M3L-58): fails
 * when a file icon colour drops below 3:1 on a background it sits on, in
 * either theme. `pnpm check:contrast` runs it after `bin/check-contrast.mjs`.
 *
 * It reads the built file icon theme
 * (`dist/themes/vscode-icons/m3l-icon-theme.json`), the built M3L colour
 * themes and `FILE_ICON_BACKGROUNDS` (`dist/vscode-icons/themes.js`), so run
 * `pnpm build` first. A stale build gives a stale result. It is a script of
 * its own so the text gate's tests need no icon fixtures.
 *
 * Usage: `node bin/check-icon-contrast.mjs [--dist <dir>]`, where `--dist`
 * defaults to `dist/` at the repository root.
 *
 * Exit codes: 0 every pair passes, 1 at least one pair is below 3:1, 2 the
 * built files could not be read, a colour is missing, or there was nothing
 * to check.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { ICON_FLOOR } from "./lib/contrast.mjs";
import { checkFileIconContrast } from "./lib/icon-contrast.mjs";
import { repoRoot } from "./lib/report.mjs";

/** Prints `cannot check icon contrast: <reason>` and exits 2. */
function cannotCheck(error, hint = "") {
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`cannot check icon contrast: ${reason}${hint}\n`);
  process.exit(2);
}

let args;
try {
  args = parseArgs({ options: { dist: { type: "string" } } });
} catch (error) {
  cannotCheck(error, "; usage: check-icon-contrast.mjs [--dist <dir>]");
}
const distDir = path.resolve(args.values.dist ?? path.join(repoRoot(), "dist"));
const STALE = `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`;

let iconTheme;
let workbench;
let backgrounds;
try {
  const readJson = async (...parts) =>
    JSON.parse(await readFile(path.join(distDir, ...parts), "utf8"));
  iconTheme = await readJson("themes", "vscode-icons", "m3l-icon-theme.json");
  workbench = {};
  for (const variant of ["light", "dark"]) {
    const file = `m3l-${variant}.json`;
    const { colors } = await readJson("themes", "vscode", file);
    if (colors === null || typeof colors !== "object") {
      throw new Error(`${file} has no colors object`);
    }
    workbench[variant] = colors;
  }
  const module = path.join(distDir, "vscode-icons", "themes.js");
  ({ FILE_ICON_BACKGROUNDS: backgrounds } = await import(
    pathToFileURL(module).href
  ));
  if (!Array.isArray(backgrounds) || backgrounds.length === 0) {
    throw new Error(`${module} exports no FILE_ICON_BACKGROUNDS`);
  }
} catch (error) {
  cannotCheck(error, STALE);
}

let results;
try {
  results = checkFileIconContrast(iconTheme, workbench, backgrounds);
} catch (error) {
  cannotCheck(error);
}

const line = (r) =>
  `${r.theme.padEnd(5)} ${r.fg} on ${r.bg}: ${r.fgHex} on ${r.bgHex} = ${r.ratio.toFixed(2)}:1`;
const failures = results.filter((r) => !r.pass);
if (failures.length > 0) {
  process.stderr.write(
    `file-icons: ${failures.length} of ${results.length} pairs are below ${ICON_FLOOR}:1\n`,
  );
  for (const failure of failures) process.stderr.write(`  ${line(failure)}\n`);
  process.exit(1);
}
process.stdout.write(
  `ok file-icons: all ${results.length} pairs reach ${ICON_FLOOR}:1. Tightest per theme:\n`,
);
for (const theme of ["light", "dark"]) {
  const tightest = results
    .filter((r) => r.theme === theme)
    .reduce((a, b) => (b.ratio < a.ratio ? b : a));
  process.stdout.write(`  ${line(tightest)}\n`);
}
