/**
 * The shared file layer of the install command: reading targets and assets,
 * and applying a plan with backups and atomic writes.
 */
import { randomBytes } from "node:crypto";
import {
  constants,
  copyFile,
  lstat,
  mkdir,
  open,
  readFile,
  realpath,
  rename,
  rm,
  stat,
  type FileHandle,
} from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { errorCode, errorText, InstallError } from "./errors.js";

/** Which theme variants to install. `both` is the default. */
export type Variant = "light" | "dark" | "both";

/**
 * One file the install command manages. `before` is the current content
 * (`undefined` when the file does not exist) and `after` the wanted content;
 * equal strings mean the file is left alone.
 */
export interface FileAction {
  /** Absolute path of the target file. */
  readonly path: string;
  /** Current content, or `undefined` when the file is missing. */
  readonly before: string | undefined;
  /** Content the file should hold after the install. */
  readonly after: string;
  /** When true, rewriting the file drops comments the backup still holds. */
  readonly dropsComments?: boolean;
  /**
   * Folder for this file's backups, for a file whose own folder the terminal
   * loads wholesale. Without it the backup sits beside the file.
   */
  readonly backupDir?: string;
}

/** Everything one install run changes, computed before any write. */
export interface InstallPlan {
  /** The file actions, applied in order. */
  readonly actions: readonly FileAction[];
  /** A `next:` hint printed after the actions, when the user must act. */
  readonly next?: string;
}

/** Where `applyPlan` prints. A subset of `InstallContext`. */
export interface Output {
  /** Prints one line to standard output. */
  readonly stdout: (line: string) => void;
  /** Prints one line to standard error. */
  readonly stderr: (line: string) => void;
}

/** Upper bound on `-1`, `-2`, ... backup name suffixes tried. */
const MAX_BACKUP_SUFFIX = 999;

/**
 * Reads a UTF-8 file that may not exist.
 *
 * @param path - Absolute path to read.
 * @returns the content, or `undefined` when the file does not exist.
 * @throws {@link InstallError} naming the file for any other failure,
 * including a directory sitting on the path or a dangling symlink.
 *
 * @example
 * ```ts
 * import { readOptional } from "./apply.js";
 *
 * const current = await readOptional("/home/me/.config/ghostty/config");
 * ```
 */
export async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (errorCode(error) !== "ENOENT") {
      throw new InstallError(`cannot read ${path} (${errorText(error)})`, {
        cause: error,
      });
    }
  }
  // Missing, or a symlink whose target is missing: writing through a
  // dangling link would replace the link, so that is a failure.
  try {
    await lstat(path);
  } catch (error) {
    if (errorCode(error) === "ENOENT") return undefined;
    throw new InstallError(`cannot read ${path} (${errorText(error)})`, {
      cause: error,
    });
  }
  throw new InstallError(`cannot read ${path}: it is a link to a missing file`);
}

/**
 * Reads a theme asset shipped with the package.
 *
 * @param path - Absolute path of the asset.
 * @returns the asset's UTF-8 content.
 * @throws {@link InstallError} naming the asset when it cannot be read.
 *
 * @example
 * ```ts
 * import { readAsset } from "./apply.js";
 *
 * const theme = await readAsset("/pkg/dist/themes/ghostty/m3l-dark");
 * ```
 */
export async function readAsset(path: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    throw new InstallError(
      `cannot read theme asset ${path} (${errorText(error)})`,
      { cause: error },
    );
  }
}

const BOM = "\uFEFF";

/**
 * Splits a leading UTF-8 byte order mark (U+FEFF) off a file's text, so the
 * body can be parsed and the mark put back on write.
 *
 * @param text - A file's content.
 * @returns the mark (`""` when there is none) and the text after it.
 *
 * @example
 * ```ts
 * import { splitBom } from "./apply.js";
 *
 * const { bom, body } = splitBom("\uFEFF{}");
 * // bom === "\uFEFF", body === "{}"
 * ```
 */
export function splitBom(text: string): { bom: string; body: string } {
  const bom = text.startsWith(BOM) ? BOM : "";
  return { bom, body: text.slice(bom.length) };
}

/**
 * Formats a date as the UTC backup stamp `YYYYMMDDTHHMMSSZ`.
 *
 * @param date - The moment to format.
 * @returns the stamp, for example `20261208T171500Z`.
 *
 * @example
 * ```ts
 * import { backupStamp } from "./apply.js";
 *
 * backupStamp(new Date("2026-12-08T17:15:00Z")); // "20261208T171500Z"
 * ```
 */
export function backupStamp(date: Date): string {
  return `${date.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
}

/**
 * Applies a plan: prints one line per file, creates missing files, backs up
 * and atomically replaces differing ones, and leaves equal ones alone. A
 * symlinked file is rewritten at its real target, so the link survives, and
 * keeps its permission bits. A dry run prints `would ...` lines and touches
 * nothing. Prints the plan's `next:` hint last.
 *
 * @param plan - The plan to apply.
 * @param out - Where to print.
 * @param stamp - The backup stamp, from {@link backupStamp}.
 * @param dryRun - When true, write nothing.
 * @throws {@link InstallError} naming the file on the first failure; the
 * remaining actions are not applied.
 *
 * @example
 * ```ts
 * import { applyPlan, backupStamp } from "./apply.js";
 *
 * await applyPlan(plan, ctx, backupStamp(new Date()), false);
 * ```
 */
export async function applyPlan(
  plan: InstallPlan,
  out: Output,
  stamp: string,
  dryRun: boolean,
): Promise<void> {
  for (const action of plan.actions) {
    const { path, before, after } = action;
    if (before === after) {
      out.stdout(`unchanged ${path}`);
    } else if (before === undefined) {
      if (!dryRun) {
        await makeParent(path);
        await writeAtomic(path, after);
      }
      out.stdout(`${dryRun ? "would create" : "created"} ${path}`);
    } else if (dryRun) {
      out.stdout(`would update ${path}`);
      if (action.dropsComments === true) {
        out.stderr(
          `note: comments in ${path} would not be kept; the backup would hold them`,
        );
      }
    } else {
      const real = await resolveLink(path);
      const backup = await backUp(
        real,
        join(action.backupDir ?? dirname(path), basename(path)),
        stamp,
      );
      await writeAtomic(real, after, await modeOf(real));
      out.stdout(`updated ${path} (backup: ${backup})`);
      if (action.dropsComments === true) {
        out.stderr(
          `note: comments in ${path} were not kept; they are in ${backup}`,
        );
      }
    }
  }
  if (plan.next !== undefined) out.stdout(plan.next);
}

async function makeDir(dir: string, forPath: string): Promise<void> {
  try {
    await mkdir(dir, { recursive: true });
  } catch (error) {
    throw new InstallError(
      `cannot create the folder ${dir} for ${forPath} (${errorText(error)})`,
      { cause: error },
    );
  }
}

async function makeParent(path: string): Promise<void> {
  await makeDir(dirname(path), path);
}

/** The real file behind `path`, following any symlinks. */
async function resolveLink(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    throw new InstallError(`cannot resolve ${path} (${errorText(error)})`, {
      cause: error,
    });
  }
}

/** The permission bits of an existing file. */
async function modeOf(path: string): Promise<number> {
  try {
    return (await stat(path)).mode & 0o7777;
  } catch (error) {
    throw new InstallError(
      `cannot read the mode of ${path} (${errorText(error)})`,
      {
        cause: error,
      },
    );
  }
}

/**
 * Copies `source` to the first free `<name>.m3l-backup-<stamp>[-n]`, where
 * `name` is the backup path stem (folder and file name) for the target.
 */
async function backUp(
  source: string,
  stem: string,
  stamp: string,
): Promise<string> {
  await makeDir(dirname(stem), source);
  const base = `${stem}.m3l-backup-${stamp}`;
  for (let n = 0; n <= MAX_BACKUP_SUFFIX; n++) {
    const candidate = n === 0 ? base : `${base}-${String(n)}`;
    try {
      await copyFile(source, candidate, constants.COPYFILE_EXCL);
      return candidate;
    } catch (error) {
      if (errorCode(error) === "EEXIST") continue;
      throw new InstallError(
        `cannot back up ${source} to ${candidate} (${errorText(error)})`,
        { cause: error },
      );
    }
  }
  throw new InstallError(
    `cannot back up ${source}: ${base} through -${String(MAX_BACKUP_SUFFIX)} all exist`,
  );
}

/**
 * Writes `content` to a temp file beside `path` through a file handle, syncs
 * and closes it, then renames it over `path`. `mode`, when given, is set on
 * the temp file so the replaced file keeps its permission bits.
 */
async function writeAtomic(
  path: string,
  content: string,
  mode?: number,
): Promise<void> {
  const temp = join(
    dirname(path),
    `.${basename(path)}.m3l-tmp-${randomBytes(6).toString("hex")}`,
  );
  let handle: FileHandle | undefined;
  try {
    handle = await open(temp, "wx");
    await handle.writeFile(content, "utf8");
    if (mode !== undefined) await handle.chmod(mode);
    await handle.sync();
    const opened = handle;
    handle = undefined;
    await opened.close();
    await rename(temp, path);
  } catch (error) {
    // Cleanup is best effort: the write failure below is what the user must
    // see, and a leftover temp file is named after the target it belongs to.
    try {
      await handle?.close();
    } catch {
      // See above: the original failure is reported instead.
    }
    try {
      await rm(temp, { force: true });
    } catch {
      // See above: the original failure is reported instead.
    }
    throw new InstallError(`cannot write ${path} (${errorText(error)})`, {
      cause: error,
    });
  }
}
