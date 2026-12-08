#!/usr/bin/env node
/**
 * The contrast gate (tracker: M3L-52, M3L-217): fails when a text colour
 * drops below 4.5:1 on what it sits on, in either theme. It checks two sets:
 *
 * - the syntax colours on every surface, from the tokens (`lib/contrast.mjs`);
 * - the VS Code workbench text pairs (`TEXT_PAIRS`), on the built themes in
 *   `dist/` (`lib/workbench-contrast.mjs`), so run `pnpm build` first. The
 *   check reads whatever build is there: a stale build gives a stale result.
 * - the Ghostty text pairs (`GHOSTTY_TEXT_PAIRS`, tracker: M3L-207), on the
 *   built Ghostty themes in `dist/` (`lib/ghostty-contrast.mjs`).
 *
 * Usage: `node bin/check-contrast.mjs [--dist <dir>] [dtcg-dir]`. The
 * directory defaults to the vendored `design/source/dtcg`; a test passes
 * another one. With a directory the workbench and Ghostty checks are skipped,
 * because the built themes come from the vendored tokens, not from that directory.
 * `--dist` names where the built themes, `vscode/workbench-colors.js` and
 * `ghostty/theme.js` are
 * read from, and defaults to `dist/` at the repository root.
 *
 * Exit codes: 0 every pair passes, 1 at least one pair is below the floor,
 * 2 the tokens or the built themes could not be read, a colour is missing,
 * or there were no workbench or Ghostty pairs to check.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  checkSyntaxContrast,
  loadThemes,
  TEXT_FLOOR,
} from "./lib/contrast.mjs";
import { repoRoot } from "./lib/report.mjs";
import {
  checkGhosttyContrast,
  parseGhosttyTheme,
} from "./lib/ghostty-contrast.mjs";
import { checkWorkbenchContrast } from "./lib/workbench-contrast.mjs";

/** Prints `cannot check contrast: <reason>` and exits 2. */
function cannotCheck(error, hint = "") {
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`cannot check contrast: ${reason}${hint}\n`);
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    options: { dist: { type: "string" } },
    allowPositionals: true,
  });
} catch (error) {
  cannotCheck(error, "; usage: check-contrast.mjs [--dist <dir>] [dtcg-dir]");
}
if (args.positionals.length > 1) {
  cannotCheck(
    `expected at most one dtcg-dir, got ${args.positionals.length}`,
    "; usage: check-contrast.mjs [--dist <dir>] [dtcg-dir]",
  );
}
const dtcgArg = args.positionals[0];
const root = repoRoot();
const dtcgDir = dtcgArg ?? path.join(root, "design", "source", "dtcg");
const distDir = path.resolve(args.values.dist ?? path.join(root, "dist"));

/** The built themes' workbench colours and the text pairs, from `distDir`. */
async function loadBuiltWorkbench() {
  const colorsOf = async (variant) => {
    const file = path.join(distDir, "themes", "vscode", `m3l-${variant}.json`);
    const { colors } = JSON.parse(await readFile(file, "utf8"));
    if (colors === null || typeof colors !== "object") {
      throw new Error(`${file} has no colors object`);
    }
    return colors;
  };
  const themes = {
    light: await colorsOf("light"),
    dark: await colorsOf("dark"),
  };
  const module = path.join(distDir, "vscode", "workbench-colors.js");
  const { TEXT_PAIRS } = await import(pathToFileURL(module).href);
  if (!Array.isArray(TEXT_PAIRS)) {
    throw new Error(`${module} does not export TEXT_PAIRS`);
  }
  return { themes, pairs: TEXT_PAIRS };
}

/** The built Ghostty themes and their text pairs, from `distDir`. */
async function loadBuiltGhostty() {
  const themeOf = async (variant) => {
    const file = path.join(distDir, "themes", "ghostty", `m3l-${variant}`);
    return parseGhosttyTheme(await readFile(file, "utf8"));
  };
  const themes = { light: await themeOf("light"), dark: await themeOf("dark") };
  const module = path.join(distDir, "ghostty", "theme.js");
  const { GHOSTTY_TEXT_PAIRS } = await import(pathToFileURL(module).href);
  if (!Array.isArray(GHOSTTY_TEXT_PAIRS)) {
    throw new Error(`${module} does not export GHOSTTY_TEXT_PAIRS`);
  }
  return { themes, pairs: GHOSTTY_TEXT_PAIRS };
}

let syntax;
try {
  syntax = checkSyntaxContrast(await loadThemes(dtcgDir));
} catch (error) {
  cannotCheck(error);
}

let workbench = [];
if (dtcgArg === undefined) {
  let built;
  try {
    built = await loadBuiltWorkbench();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    workbench = checkWorkbenchContrast(built.themes, built.pairs);
  } catch (error) {
    cannotCheck(error);
  }
  if (workbench.length === 0) {
    cannotCheck(
      `no workbench text pairs to check in ${distDir}`,
      "; TEXT_PAIRS is empty or names no theme",
    );
  }
} else {
  process.stdout.write(
    "workbench check skipped: the built themes come from the vendored tokens, not from the given directory\n",
  );
}

let ghostty = [];
if (dtcgArg === undefined) {
  let built;
  try {
    built = await loadBuiltGhostty();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    ghostty = checkGhosttyContrast(built.themes, built.pairs);
  } catch (error) {
    cannotCheck(error);
  }
  if (ghostty.length === 0) {
    cannotCheck(
      `no Ghostty text pairs to check in ${distDir}`,
      "; GHOSTTY_TEXT_PAIRS is empty or names no theme",
    );
  }
}

const syntaxLine = (r) =>
  `${r.theme.padEnd(5)} ${r.role.padEnd(11)} on ${r.surface}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)}:1`;
const workbenchLine = (r) =>
  `${r.theme.padEnd(5)} ${r.fg} on ${r.bg}: ${r.fgHex} on ${r.bgHex} = ${r.ratio.toFixed(2)}:1`;

const sets = [
  { label: "syntax", results: syntax, line: syntaxLine },
  { label: "workbench", results: workbench, line: workbenchLine },
  { label: "ghostty", results: ghostty, line: workbenchLine },
].filter((set) => set.results.length > 0);

let failed = false;
for (const { label, results, line } of sets) {
  const failures = results.filter((r) => !r.pass);
  if (failures.length === 0) continue;
  failed = true;
  process.stderr.write(
    `${label}: ${failures.length} of ${results.length} pairs are below ${TEXT_FLOOR}:1\n`,
  );
  for (const failure of failures) process.stderr.write(`  ${line(failure)}\n`);
}
if (failed) process.exit(1);

for (const { label, results, line } of sets) {
  process.stdout.write(
    `ok ${label}: all ${results.length} pairs reach ${TEXT_FLOOR}:1. Tightest per theme:\n`,
  );
  for (const theme of new Set(results.map((r) => r.theme))) {
    const tightest = results
      .filter((r) => r.theme === theme)
      .reduce((a, b) => (b.ratio < a.ratio ? b : a));
    process.stdout.write(`  ${line(tightest)}\n`);
  }
}
