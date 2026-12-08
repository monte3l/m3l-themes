import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { InstallContext } from "../../src/install/cli.js";

/** Repository root: holds the committed theme copies in the assets layout. */
export const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

/** Fixed clock: its UTC stamp is `20261208T171500Z`. */
export const FIXED_NOW = new Date("2026-12-08T17:15:00Z");
export const STAMP = "20261208T171500Z";

export interface Sandbox {
  readonly root: string;
  readonly home: string;
  readonly stdout: string[];
  readonly stderr: string[];
  ctx(overrides?: Partial<InstallContext>): InstallContext;
  write(path: string, content: string): Promise<void>;
  read(path: string): Promise<string>;
  /** Relative path -> content of every file under the sandbox root. */
  snapshot(): Promise<Map<string, string>>;
  cleanup(): Promise<void>;
}

export async function makeSandbox(
  platform: NodeJS.Platform,
  env: Record<string, string | undefined> = {},
): Promise<Sandbox> {
  const root = await mkdtemp(join(tmpdir(), "m3l-install-"));
  const home = join(root, "home");
  await mkdir(home, { recursive: true });
  const stdout: string[] = [];
  const stderr: string[] = [];
  const walk = async (dir: string, out: Map<string, string>): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        out.set(`${full.slice(root.length + 1)}/`, "");
        await walk(full, out);
      } else {
        out.set(full.slice(root.length + 1), await readFile(full, "utf8"));
      }
    }
  };
  return {
    root,
    home,
    stdout,
    stderr,
    ctx: (overrides = {}) => ({
      platform,
      home,
      env,
      assetsDir: repoRoot,
      now: () => FIXED_NOW,
      stdout: (line) => {
        stdout.push(line);
      },
      stderr: (line) => {
        stderr.push(line);
      },
      ...overrides,
    }),
    write: async (path, content) => {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, content);
    },
    read: (path) => readFile(path, "utf8"),
    snapshot: async () => {
      const out = new Map<string, string>();
      await walk(root, out);
      return out;
    },
    cleanup: () => rm(root, { recursive: true, force: true }),
  };
}

export function readAsset(...parts: string[]): Promise<string> {
  return readFile(join(repoRoot, ...parts), "utf8");
}
