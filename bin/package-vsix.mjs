#!/usr/bin/env node
/**
 * Packages the VS Code extension as a `.vsix` file, without publishing it
 * (tracker: M3L-215). Publishing is a separate release step (decision 0003).
 *
 * `pnpm build` must run first: it writes the theme files that this
 * script copies. The script stages the extension in `out/vscode/`:
 *
 * - `package.json` from `vscode/extension.json`, with the version of the
 *   root `package.json`, so release-please moves one version for both;
 * - `README.md` from `vscode/README.md` (the root README has badges that
 *   the Marketplace does not accept);
 * - `LICENSE` from the repository root;
 * - the icon from the vendored brand assets in `design/`, under the name the
 *   manifest's `icon` field gives, and the brand licence notice next to it
 *   (tracker: M3L-224);
 * - `themes/` from `dist/themes/vscode/`, the files the Terrazzo plugin wrote;
 * - `icons/` from `dist/themes/vscode-icons/`: the file icon theme and the
 *   product icon theme the manifest's `iconThemes` and `productIconThemes`
 *   name, and every font file those themes load (decision 0006, tracker:
 *   M3L-58).
 *
 * Then it runs `vsce package` there and writes `out/m3l-themes.vsix`. The
 * staging folder is rebuilt on every run, so a stale theme file never ships.
 * Any missing input or a failed `vsce` run exits non-zero.
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  BRAND_LICENSE_NAME,
  BRAND_LICENSE_SOURCE,
  ICON_SOURCE,
  MIN_ICON_SIZE,
  pngSize,
} from "./lib/vsix-assets.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stage = path.join(root, "out", "vscode");
const vsixPath = path.join(root, "out", "m3l-themes.vsix");
const themesDir = path.join(root, "dist", "themes", "vscode");
const iconsDir = path.join(root, "dist", "themes", "vscode-icons");

/** Prints one error line and exits non-zero. */
function fail(message) {
  console.error(`package-vsix: ${message}`);
  process.exit(1);
}

const rootPkg = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
);
const manifest = JSON.parse(
  readFileSync(path.join(root, "vscode", "extension.json"), "utf8"),
);
if (typeof rootPkg.version !== "string") {
  fail("package.json has no version string");
}
manifest.version = rootPkg.version;

const themes = manifest.contributes?.themes;
if (!Array.isArray(themes) || themes.length === 0) {
  fail("vscode/extension.json declares no contributes.themes");
}

// vsce refuses an SVG icon, and the extension root is the staging folder,
// so the icon must be a PNG file name with no folder.
if (typeof manifest.icon !== "string" || !/^[\w-]+\.png$/.test(manifest.icon)) {
  fail("vscode/extension.json must name a PNG file as icon, such as icon.png");
}
const iconSource = path.join(root, ICON_SOURCE);
if (!existsSync(iconSource)) {
  fail(`${ICON_SOURCE} is missing: re-sync design/ from m3l-design`);
}
let iconSize;
try {
  iconSize = pngSize(readFileSync(iconSource));
} catch (error) {
  fail(`${ICON_SOURCE}: ${error instanceof Error ? error.message : error}`);
}
if (iconSize.width < MIN_ICON_SIZE || iconSize.height < MIN_ICON_SIZE) {
  fail(
    `${ICON_SOURCE} is ${iconSize.width} x ${iconSize.height}, smaller than ${MIN_ICON_SIZE} x ${MIN_ICON_SIZE}`,
  );
}
const brandLicense = path.join(root, BRAND_LICENSE_SOURCE);
if (!existsSync(brandLicense)) {
  fail(`${BRAND_LICENSE_SOURCE} is missing: re-sync design/ from m3l-design`);
}

rmSync(stage, { recursive: true, force: true });
rmSync(vsixPath, { force: true });
mkdirSync(path.join(stage, "themes"), { recursive: true });

for (const theme of themes) {
  const name = path.posix.basename(theme.path);
  // The theme is staged as themes/<name>, so the manifest must point there.
  if (path.posix.normalize(theme.path) !== `themes/${name}`) {
    fail(`theme path ${theme.path} must be ./themes/<file>.json`);
  }
  const source = path.join(themesDir, name);
  if (!existsSync(source)) {
    fail(`${path.relative(root, source)} is missing: run \`pnpm build\` first`);
  }
  copyFileSync(source, path.join(stage, "themes", name));
}

// Each icon theme is staged as icons/<name>, and its fonts next to it, so a
// font path must be a bare ./<file> name.
const iconThemes = [
  ...(manifest.contributes?.iconThemes ?? []),
  ...(manifest.contributes?.productIconThemes ?? []),
];
if (iconThemes.length === 0) {
  fail("vscode/extension.json declares no iconThemes or productIconThemes");
}
mkdirSync(path.join(stage, "icons"));
const iconFiles = new Set();
for (const theme of iconThemes) {
  const name = path.posix.basename(theme.path);
  if (path.posix.normalize(theme.path) !== `icons/${name}`) {
    fail(`icon theme path ${theme.path} must be ./icons/<file>.json`);
  }
  const source = path.join(iconsDir, name);
  if (!existsSync(source)) {
    fail(`${path.relative(root, source)} is missing: run \`pnpm build\` first`);
  }
  iconFiles.add(name);
  const { fonts } = JSON.parse(readFileSync(source, "utf8"));
  for (const src of (fonts ?? []).flatMap((font) => font.src ?? [])) {
    const font = path.posix.basename(src.path);
    if (path.posix.normalize(src.path) !== font) {
      fail(`${name}: font path ${src.path} must be ./<file>`);
    }
    iconFiles.add(font);
  }
}
for (const name of iconFiles) {
  const source = path.join(iconsDir, name);
  if (!existsSync(source)) {
    fail(`${path.relative(root, source)} is missing: run \`pnpm build\` first`);
  }
  copyFileSync(source, path.join(stage, "icons", name));
}

writeFileSync(
  path.join(stage, "package.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
copyFileSync(
  path.join(root, "vscode", "README.md"),
  path.join(stage, "README.md"),
);
copyFileSync(path.join(root, "LICENSE"), path.join(stage, "LICENSE"));
copyFileSync(iconSource, path.join(stage, manifest.icon));
copyFileSync(brandLicense, path.join(stage, BRAND_LICENSE_NAME));

const require = createRequire(import.meta.url);
const vsce = path.join(
  path.dirname(require.resolve("@vscode/vsce/package.json")),
  "vsce",
);
const result = spawnSync(
  process.execPath,
  [vsce, "package", "--no-dependencies", "--out", vsixPath],
  { cwd: stage, stdio: "inherit" },
);
if (result.error) fail(`could not run vsce: ${result.error.message}`);
if (result.status !== 0) {
  fail(
    result.signal
      ? `vsce package was killed by ${result.signal}`
      : `vsce package exited with ${result.status}`,
  );
}
console.log(`package-vsix: wrote ${path.relative(root, vsixPath)}`);
