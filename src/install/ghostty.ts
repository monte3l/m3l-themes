/**
 * Ghostty: copies the theme files and sets the `theme` line in the config.
 */
import { join } from "node:path";

import {
  readAsset,
  readOptional,
  splitBom,
  type FileAction,
  type InstallPlan,
  type Variant,
} from "./apply.js";
import { InstallError } from "./errors.js";
import type { InstallContext } from "./cli.js";

const ACTIVE_THEME_LINE = /^\s*theme\s*=/;

/** The config file to edit and its current content, if any. */
interface ConfigFile {
  readonly path: string;
  readonly content: string | undefined;
}

async function firstExisting(dir: string): Promise<ConfigFile | undefined> {
  for (const name of ["config.ghostty", "config"]) {
    const path = join(dir, name);
    const content = await readOptional(path);
    if (content !== undefined) return { path, content };
  }
  return undefined;
}

/**
 * Mirrors Ghostty 1.3 `preferredDefaultFilePath`: on macOS the app-support
 * config wins, then an existing XDG config, else a new app-support
 * `config.ghostty`; on Linux the XDG config, else a new `config.ghostty`.
 */
async function configFile(
  platform: "darwin" | "linux",
  home: string,
  xdgDir: string,
): Promise<ConfigFile> {
  const appDir = join(
    home,
    "Library",
    "Application Support",
    "com.mitchellh.ghostty",
  );
  const primary = platform === "darwin" ? appDir : xdgDir;
  const dirs = platform === "darwin" ? [appDir, xdgDir] : [xdgDir];
  for (const dir of dirs) {
    const found = await firstExisting(dir);
    if (found !== undefined) return found;
  }
  return { path: join(primary, "config.ghostty"), content: undefined };
}

/**
 * Sets the active `theme` line of a Ghostty config. Replaces the last active
 * `theme =` line (a `#` comment is not active) and leaves every other line
 * byte-for-byte, or appends one when there is none. Keeps `\r\n` endings
 * and a leading byte order mark.
 *
 * @param text - The config's current content (`""` for a new file).
 * @param value - The theme value, for example `light:m3l-light,dark:m3l-dark`.
 * @returns the new config content.
 *
 * @example
 * ```ts
 * import { setThemeLine } from "./ghostty.js";
 *
 * setThemeLine("font-size = 12\n", "m3l-dark");
 * // "font-size = 12\ntheme = m3l-dark\n"
 * ```
 */
function setThemeLine(text: string, value: string): string {
  const { bom, body } = splitBom(text);
  return `${bom}${setThemeLineIn(body, value)}`;
}

function setThemeLineIn(text: string, value: string): string {
  const wanted = `theme = ${value}`;
  const lines = text.split("\n");
  const last = lines.findLastIndex((line) => ACTIVE_THEME_LINE.test(line));
  if (last !== -1) {
    return lines
      .map((line, i) =>
        i === last ? `${wanted}${line.endsWith("\r") ? "\r" : ""}` : line,
      )
      .join("\n");
  }
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const gap = text === "" || text.endsWith("\n") ? "" : eol;
  return `${text}${gap}${wanted}${eol}`;
}

/**
 * Plans the Ghostty install: the selected theme files under
 * `<xdg>/ghostty/themes/` and the `theme` line in the config file.
 *
 * @param ctx - The install context.
 * @param variant - Which themes to install and activate.
 * @returns the plan; nothing is written.
 * @throws {@link InstallError} on a platform other than macOS or Linux, or
 * when an asset or target cannot be read.
 *
 * @example
 * ```ts
 * import { planGhostty } from "./ghostty.js";
 *
 * const plan = await planGhostty(ctx, "both");
 * ```
 */
export async function planGhostty(
  ctx: InstallContext,
  variant: Variant,
): Promise<InstallPlan> {
  const { platform } = ctx;
  if (platform !== "darwin" && platform !== "linux") {
    throw new InstallError("Ghostty install supports macOS and Linux");
  }
  const xdgEnv = ctx.env["XDG_CONFIG_HOME"];
  const xdg =
    xdgEnv !== undefined && xdgEnv !== "" ? xdgEnv : join(ctx.home, ".config");
  const xdgDir = join(xdg, "ghostty");
  const names =
    variant === "both" ? ["m3l-light", "m3l-dark"] : [`m3l-${variant}`];
  const actions: FileAction[] = [];
  for (const name of names) {
    const after = await readAsset(join(ctx.assetsDir, "ghostty", name));
    const path = join(xdgDir, "themes", name);
    actions.push({
      path,
      before: await readOptional(path),
      after,
      // Ghostty lists every file in themes/, so backups live beside it.
      backupDir: join(xdgDir, "m3l-backups"),
    });
  }
  const config = await configFile(platform, ctx.home, xdgDir);
  const value =
    variant === "both" ? "light:m3l-light,dark:m3l-dark" : `m3l-${variant}`;
  actions.push({
    path: config.path,
    before: config.content,
    after: setThemeLine(config.content ?? "", value),
  });
  return { actions };
}
