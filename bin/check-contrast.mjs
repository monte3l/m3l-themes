#!/usr/bin/env node
/**
 * The contrast gate (tracker: M3L-52, M3L-217): fails when a text colour
 * drops below 4.5:1 on what it sits on, in either theme. It checks two sets:
 *
 * - the syntax colours on every surface, from the tokens (`lib/contrast.mjs`);
 * - the VS Code workbench text pairs (`TEXT_PAIRS`), on the built themes in
 *   `dist/` (`lib/workbench-contrast.mjs`), so run `pnpm build` first. The
 *   check reads whatever build is there: a stale build gives a stale result.
 * - every VS Code syntax colour on every highlight it can sit on
 *   (`SYNTAX_HIGHLIGHT_PAIRS`, decision 0007, tracker: M3L-223), as the
 *   "vscode-syntax" set: `syntax.<role>` reads the built theme's
 *   `tokenColors` rule named after the role.
 * - the Ghostty text pairs (`GHOSTTY_TEXT_PAIRS`, tracker: M3L-207), on the
 *   built Ghostty themes in `dist/` (`lib/ghostty-contrast.mjs`).
 * - the iTerm2 preset text pairs (`ITERM2_TEXT_PAIRS`, tracker: M3L-208), on
 *   the built presets in `dist/themes/iterm2/` (`lib/iterm2-colors.mjs`).
 * - the Zed text pairs (`ZED_TEXT_PAIRS`, tracker: M3L-210), on the built
 *   Zed theme family in `dist/` (`lib/zed-contrast.mjs`).
 * - the Windows Terminal text pairs (`WINDOWS_TERMINAL_TEXT_PAIRS`, tracker:
 *   M3L-209), on the built schemes in `dist/themes/windows-terminal/m3l.json`.
 * - the JetBrains scheme text pairs (`JETBRAINS_TEXT_PAIRS`, tracker:
 *   M3L-211), on the built schemes in `dist/themes/jetbrains/`
 *   (`lib/jetbrains-scheme.mjs`).
 *
 * Usage: `node bin/check-contrast.mjs [--dist <dir>] [dtcg-dir]`. The
 * directory defaults to the vendored `design/source/dtcg`; a test passes
 * another one. With a directory the workbench, Ghostty, iTerm2, Zed, Windows
 * Terminal and JetBrains checks are skipped, because the built themes come
 * from the vendored tokens, not from that directory. `--dist` names where the
 * built themes, `vscode/workbench-colors.js`, `ghostty/theme.js`,
 * `iterm2/preset.js`, `zed/theme.js`, `windows-terminal/scheme.js` and
 * `jetbrains/scheme.js` are read from, and defaults to `dist/` at the
 * repository root.
 *
 * Exit codes: 0 every pair passes, 1 at least one pair is below the floor,
 * 2 the tokens or the built themes could not be read, a colour is missing,
 * or there were no workbench, syntax highlight, Ghostty, Zed or Windows
 * Terminal pairs to check.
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
import { parseItermColors } from "./lib/iterm2-colors.mjs";
import { parseIcls } from "./lib/jetbrains-scheme.mjs";
import { checkWorkbenchContrast } from "./lib/workbench-contrast.mjs";
import { checkZedContrast, parseZedThemeFamily } from "./lib/zed-contrast.mjs";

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

/**
 * The built themes' workbench colours, with each `tokenColors` rule's
 * foreground added as `syntax.<rule name>`, and the workbench and syntax
 * highlight text pairs, from `distDir`.
 */
async function loadBuiltWorkbench() {
  const colorsOf = async (variant) => {
    const file = path.join(distDir, "themes", "vscode", `m3l-${variant}.json`);
    const { colors, tokenColors } = JSON.parse(await readFile(file, "utf8"));
    if (colors === null || typeof colors !== "object") {
      throw new Error(`${file} has no colors object`);
    }
    if (!Array.isArray(tokenColors)) {
      throw new Error(`${file} has no tokenColors array`);
    }
    const syntax = {};
    for (const rule of tokenColors) {
      const foreground = rule?.settings?.foreground;
      if (typeof rule?.name === "string" && typeof foreground === "string") {
        syntax[`syntax.${rule.name}`] = foreground;
      }
    }
    return { ...colors, ...syntax };
  };
  const themes = {
    light: await colorsOf("light"),
    dark: await colorsOf("dark"),
  };
  const module = path.join(distDir, "vscode", "workbench-colors.js");
  const { TEXT_PAIRS, SYNTAX_HIGHLIGHT_PAIRS } = await import(
    pathToFileURL(module).href
  );
  if (!Array.isArray(TEXT_PAIRS)) {
    throw new Error(`${module} does not export TEXT_PAIRS`);
  }
  if (!Array.isArray(SYNTAX_HIGHLIGHT_PAIRS)) {
    throw new Error(`${module} does not export SYNTAX_HIGHLIGHT_PAIRS`);
  }
  return { themes, pairs: TEXT_PAIRS, syntaxPairs: SYNTAX_HIGHLIGHT_PAIRS };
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

/** The built iTerm2 presets' colours and text pairs, from `distDir`. */
async function loadBuiltIterm2() {
  const colorsOf = async (variant) => {
    const file = path.join(
      distDir,
      "themes",
      "iterm2",
      `m3l-${variant}.itermcolors`,
    );
    return parseItermColors(await readFile(file, "utf8"));
  };
  const themes = {
    light: await colorsOf("light"),
    dark: await colorsOf("dark"),
  };
  const module = path.join(distDir, "iterm2", "preset.js");
  const { ITERM2_TEXT_PAIRS } = await import(pathToFileURL(module).href);
  if (!Array.isArray(ITERM2_TEXT_PAIRS) || ITERM2_TEXT_PAIRS.length === 0) {
    throw new Error(`${module} exports no ITERM2_TEXT_PAIRS`);
  }
  const pairs = ITERM2_TEXT_PAIRS.map(({ fg, bg, themes: only }) => ({
    fg,
    bg: [bg],
    ...(only === undefined ? {} : { themes: only }),
  }));
  return { themes, pairs };
}

/** The built Zed theme family and its text pairs, from `distDir`. */
async function loadBuiltZed() {
  const file = path.join(distDir, "themes", "zed", "m3l.json");
  const themes = parseZedThemeFamily(await readFile(file, "utf8"));
  const module = path.join(distDir, "zed", "theme.js");
  const { ZED_TEXT_PAIRS } = await import(pathToFileURL(module).href);
  if (!Array.isArray(ZED_TEXT_PAIRS)) {
    throw new Error(`${module} does not export ZED_TEXT_PAIRS`);
  }
  return { themes, pairs: ZED_TEXT_PAIRS };
}

let syntax;
try {
  syntax = checkSyntaxContrast(await loadThemes(dtcgDir));
} catch (error) {
  cannotCheck(error);
}

let workbench = [];
let vscodeSyntax = [];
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
    vscodeSyntax = checkWorkbenchContrast(built.themes, built.syntaxPairs);
  } catch (error) {
    cannotCheck(error);
  }
  if (workbench.length === 0) {
    cannotCheck(
      `no workbench text pairs to check in ${distDir}`,
      "; TEXT_PAIRS is empty or names no theme",
    );
  }
  if (vscodeSyntax.length === 0) {
    cannotCheck(
      `no syntax highlight pairs to check in ${distDir}`,
      "; SYNTAX_HIGHLIGHT_PAIRS is empty or names no theme",
    );
  }
} else {
  process.stdout.write(
    "workbench check skipped, and the Ghostty, iTerm2, Zed, Windows Terminal and JetBrains checks: the built themes come from the vendored tokens, not from the given directory\n",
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

let iterm2 = [];
if (dtcgArg === undefined) {
  let presets;
  try {
    presets = await loadBuiltIterm2();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    iterm2 = checkWorkbenchContrast(presets.themes, presets.pairs);
  } catch (error) {
    cannotCheck(error);
  }
}

let zed = [];
if (dtcgArg === undefined) {
  let built;
  try {
    built = await loadBuiltZed();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    zed = checkZedContrast(built.themes, built.pairs);
  } catch (error) {
    cannotCheck(error);
  }
  if (zed.length === 0) {
    cannotCheck(
      `no Zed text pairs to check in ${distDir}`,
      "; ZED_TEXT_PAIRS is empty or names no theme",
    );
  }
}

/** The built Windows Terminal schemes and their text pairs, from `distDir`. */
async function loadBuiltWindowsTerminal() {
  const file = path.join(distDir, "themes", "windows-terminal", "m3l.json");
  const { schemes } = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(schemes)) throw new Error(`${file} has no schemes array`);
  const module = path.join(distDir, "windows-terminal", "scheme.js");
  const { WINDOWS_TERMINAL_TEXT_PAIRS, windowsTerminalSchemeName } =
    await import(pathToFileURL(module).href);
  if (!Array.isArray(WINDOWS_TERMINAL_TEXT_PAIRS)) {
    throw new Error(`${module} does not export WINDOWS_TERMINAL_TEXT_PAIRS`);
  }
  if (typeof windowsTerminalSchemeName !== "function") {
    throw new Error(`${module} does not export windowsTerminalSchemeName`);
  }
  const schemeOf = (variant) => {
    const name = windowsTerminalSchemeName(variant);
    const found = schemes.filter((scheme) => scheme?.name === name);
    if (found.length !== 1) {
      throw new Error(`${file} has ${found.length} schemes named ${name}`);
    }
    return found[0];
  };
  const themes = { light: schemeOf("light"), dark: schemeOf("dark") };
  return { themes, pairs: WINDOWS_TERMINAL_TEXT_PAIRS };
}

let windowsTerminal = [];
if (dtcgArg === undefined) {
  let built;
  try {
    built = await loadBuiltWindowsTerminal();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    windowsTerminal = checkWorkbenchContrast(built.themes, built.pairs);
  } catch (error) {
    cannotCheck(error);
  }
  if (windowsTerminal.length === 0) {
    cannotCheck(
      `no Windows Terminal text pairs to check in ${distDir}`,
      "; WINDOWS_TERMINAL_TEXT_PAIRS is empty or names no theme",
    );
  }
}

/** The built JetBrains schemes' colours and text pairs, from `distDir`. */
async function loadBuiltJetbrains() {
  const colorsOf = async (variant) => {
    const file = path.join(
      distDir,
      "themes",
      "jetbrains",
      `m3l-${variant}.icls`,
    );
    return parseIcls(await readFile(file, "utf8"));
  };
  const themes = {
    light: await colorsOf("light"),
    dark: await colorsOf("dark"),
  };
  const module = path.join(distDir, "jetbrains", "scheme.js");
  const { JETBRAINS_TEXT_PAIRS } = await import(pathToFileURL(module).href);
  if (
    !Array.isArray(JETBRAINS_TEXT_PAIRS) ||
    JETBRAINS_TEXT_PAIRS.length === 0
  ) {
    throw new Error(`${module} exports no JETBRAINS_TEXT_PAIRS`);
  }
  const pairs = JETBRAINS_TEXT_PAIRS.map(({ fg, bg, themes: only }) => ({
    fg,
    bg: [bg],
    ...(only === undefined ? {} : { themes: only }),
  }));
  return { themes, pairs };
}

let jetbrains = [];
if (dtcgArg === undefined) {
  let schemes;
  try {
    schemes = await loadBuiltJetbrains();
  } catch (error) {
    cannotCheck(
      error,
      `; run pnpm build first (read from ${distDir}; a stale build gives a stale result)`,
    );
  }
  try {
    jetbrains = checkWorkbenchContrast(schemes.themes, schemes.pairs);
  } catch (error) {
    cannotCheck(error);
  }
}

const syntaxLine = (r) =>
  `${r.theme.padEnd(5)} ${r.role.padEnd(11)} on ${r.surface}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)}:1`;
const workbenchLine = (r) =>
  `${r.theme.padEnd(5)} ${r.fg} on ${r.bg}: ${r.fgHex} on ${r.bgHex} = ${r.ratio.toFixed(2)}:1`;

const sets = [
  { label: "syntax", results: syntax, line: syntaxLine },
  { label: "workbench", results: workbench, line: workbenchLine },
  { label: "vscode-syntax", results: vscodeSyntax, line: workbenchLine },
  { label: "ghostty", results: ghostty, line: workbenchLine },
  { label: "iterm2", results: iterm2, line: workbenchLine },
  { label: "zed", results: zed, line: workbenchLine },
  {
    label: "windows-terminal",
    results: windowsTerminal,
    line: workbenchLine,
  },
  { label: "jetbrains", results: jetbrains, line: workbenchLine },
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
