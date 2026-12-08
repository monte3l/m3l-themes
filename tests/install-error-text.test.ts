import type * as FsPromises from "node:fs/promises";

import { afterEach, describe, expect, test, vi } from "vitest";

import { run } from "../src/install/cli.js";
import { makeSandbox, type Sandbox } from "./helpers/install-sandbox.js";

// A6 needs an error that carries no `code`, which a real filesystem never
// produces, so readFile is wrapped: it fails with a plain Error for the
// Ghostty config path only and delegates everything else.
const failing = vi.hoisted(() => {
  const state: { suffix: string; reason: unknown } = {
    suffix: "",
    reason: undefined,
  };
  return state;
});
vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof FsPromises>();
  return {
    ...original,
    readFile: ((...args: Parameters<typeof original.readFile>) => {
      if (
        failing.suffix !== "" &&
        typeof args[0] === "string" &&
        args[0].endsWith(failing.suffix)
      ) {
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- intentional non-Error to verify the fallback text for a thrown plain value
        return Promise.reject(failing.reason);
      }
      return original.readFile(...args);
    }) as typeof original.readFile,
  };
});

let sb: Sandbox | undefined;
afterEach(async () => {
  failing.suffix = "";
  failing.reason = undefined;
  await sb?.cleanup();
  sb = undefined;
});

describe("error text for errors without a code (A6)", () => {
  test("a read failure uses the error message, never (undefined)", async () => {
    sb = await makeSandbox("linux");
    failing.suffix = "config.ghostty";
    failing.reason = new Error("disk exploded");
    const code = await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(code).toBe(1);
    const err = sb.stderr.join("\n");
    expect(err).toContain("config.ghostty");
    expect(err).toContain("disk exploded");
    expect(err).not.toContain("undefined");
  });

  test("a thrown plain string is shown as text, never (undefined)", async () => {
    sb = await makeSandbox("linux");
    failing.suffix = "config.ghostty";
    failing.reason = "plain failure";
    const code = await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(code).toBe(1);
    const err = sb.stderr.join("\n");
    expect(err).toContain("config.ghostty");
    expect(err).toContain("plain failure");
    expect(err).not.toContain("undefined");
  });
});
