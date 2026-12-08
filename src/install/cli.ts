/**
 * The `m3l-themes` command line: argument parsing, dispatch and exit codes.
 */
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import {
  applyPlan,
  backupStamp,
  type InstallPlan,
  type Variant,
} from "./apply.js";
import { errorCode, InstallError } from "./errors.js";
import { planGhostty } from "./ghostty.js";
import { planIterm2 } from "./iterm2.js";
import { planWindowsTerminal } from "./windows-terminal.js";

/** Everything the install command reads from or writes to its host. */
export interface InstallContext {
  /** The host platform, as `process.platform` reports it. */
  readonly platform: NodeJS.Platform;
  /** The user's home directory. */
  readonly home: string;
  /** Environment variables (`XDG_CONFIG_HOME`, `LOCALAPPDATA`). */
  readonly env: Readonly<Record<string, string | undefined>>;
  /** Folder holding the `ghostty/`, `iterm2/` and `windows-terminal/` assets. */
  readonly assetsDir: string;
  /** The current time, used to name backups. */
  readonly now: () => Date;
  /** Prints one line to standard output. */
  readonly stdout: (line: string) => void;
  /** Prints one line to standard error. */
  readonly stderr: (line: string) => void;
}

const USAGE = [
  "usage: m3l-themes install <ghostty|iterm2|windows-terminal> [--light | --dark | --both] [--dry-run]",
  "       m3l-themes --help | -h",
  "",
  "Copies the m3l theme into the terminal's config location and makes it active.",
  "  --both      install light and dark, following the system appearance (default)",
  "  --light     install and activate the light theme only",
  "  --dark      install and activate the dark theme only",
  "  --dry-run   print what would change and write nothing",
] as const;

type Terminal = "ghostty" | "iterm2" | "windows-terminal";

/** A usage error: exit 2 with a reason and the usage text on stderr. */
class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

interface Command {
  readonly terminal: Terminal;
  readonly variant: Variant;
  readonly dryRun: boolean;
}

function isTerminal(value: string): value is Terminal {
  return (
    value === "ghostty" || value === "iterm2" || value === "windows-terminal"
  );
}

function parseCommand(argv: readonly string[]): Command | "help" {
  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      strict: true,
      options: {
        help: { type: "boolean", short: "h" },
        light: { type: "boolean" },
        dark: { type: "boolean" },
        both: { type: "boolean" },
        "dry-run": { type: "boolean" },
      },
    });
  } catch (error) {
    if (
      error instanceof TypeError &&
      errorCode(error).startsWith("ERR_PARSE_ARGS_")
    ) {
      throw new UsageError(error.message);
    }
    throw error;
  }
  const { values, positionals } = parsed;
  if (values.help === true) return "help";
  const [command, terminal, ...extra] = positionals;
  if (command === undefined) throw new UsageError("no command given");
  if (command !== "install") {
    throw new UsageError(`unknown command "${command}"`);
  }
  if (terminal === undefined) throw new UsageError("no terminal given");
  if (!isTerminal(terminal)) {
    throw new UsageError(`unknown terminal "${terminal}"`);
  }
  if (extra.length > 0) {
    throw new UsageError(`unexpected argument "${extra.join(" ")}"`);
  }
  const chosen = (["light", "dark", "both"] as const).filter(
    (v) => values[v] === true,
  );
  if (chosen.length > 1) {
    throw new UsageError("use only one of --light, --dark and --both");
  }
  return {
    terminal,
    variant: chosen[0] ?? "both",
    dryRun: values["dry-run"] === true,
  };
}

function plan(
  terminal: Terminal,
  ctx: InstallContext,
  variant: Variant,
): Promise<InstallPlan> {
  switch (terminal) {
    case "ghostty":
      return planGhostty(ctx, variant);
    case "iterm2":
      return planIterm2(ctx, variant);
    case "windows-terminal":
      return planWindowsTerminal(ctx, variant);
  }
}

/**
 * Runs the `m3l-themes` command. Every file is read and the whole change is
 * planned before anything is written, so a usage error, an unsupported
 * platform, a missing asset or an unparseable config writes nothing.
 *
 * @param argv - The arguments after the program name.
 * @param ctx - The host: platform, paths, clock and output.
 * @returns the exit code: 0 success (including nothing to change), 1 runtime
 * failure (reason on stderr, naming the file), 2 usage error (reason and
 * usage on stderr).
 * @throws whatever is not an {@link InstallError}: an unexpected failure is
 * a bug and is not hidden behind an exit code.
 *
 * @example
 * ```ts
 * import { defaultContext, run } from "./cli.js";
 *
 * process.exitCode = await run(["install", "ghostty", "--dark"], defaultContext());
 * ```
 */
export async function run(
  argv: readonly string[],
  ctx: InstallContext,
): Promise<number> {
  let command: Command | "help";
  try {
    command = parseCommand(argv);
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    ctx.stderr(`m3l-themes: ${error.message}`);
    for (const line of USAGE) ctx.stderr(line);
    return 2;
  }
  if (command === "help") {
    for (const line of USAGE) ctx.stdout(line);
    return 0;
  }
  try {
    const planned = await plan(command.terminal, ctx, command.variant);
    await applyPlan(planned, ctx, backupStamp(ctx.now()), command.dryRun);
  } catch (error) {
    if (!(error instanceof InstallError)) throw error;
    ctx.stderr(`m3l-themes: ${error.message}`);
    return 1;
  }
  return 0;
}

/**
 * Builds the real install context from `process` and the user's home
 * directory. The assets are the theme files shipped beside this module, in
 * `dist/themes/`.
 *
 * @returns the context `bin.ts` passes to {@link run}.
 *
 * @example
 * ```ts
 * import { defaultContext, run } from "./cli.js";
 *
 * process.exitCode = await run(process.argv.slice(2), defaultContext());
 * ```
 */
export function defaultContext(): InstallContext {
  return {
    platform: process.platform,
    home: homedir(),
    env: process.env,
    assetsDir: fileURLToPath(new URL("../themes/", import.meta.url)),
    now: () => new Date(),
    stdout: (line) => {
      process.stdout.write(`${line}\n`);
    },
    stderr: (line) => {
      process.stderr.write(`${line}\n`);
    },
  };
}
