import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, test, vi } from "vitest";

import { defaultContext } from "../src/install/cli.js";

describe("defaultContext", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("reads platform, home and env from the host", () => {
    const ctx = defaultContext();
    expect(ctx.platform).toBe(process.platform);
    expect(ctx.home).toBe(homedir());
    expect(ctx.env).toBe(process.env);
  });

  test("assetsDir is the themes folder next to the install folder", () => {
    const installDir = fileURLToPath(
      new URL("../src/install/", import.meta.url),
    );
    const expected = join(installDir, "..", "themes");
    expect(defaultContext().assetsDir).toBe(`${expected}/`);
  });

  test("now returns a Date", () => {
    expect(defaultContext().now()).toBeInstanceOf(Date);
  });

  test("stdout writes the line plus a newline to process.stdout", () => {
    const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    const err = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    defaultContext().stdout("hello");
    expect(out).toHaveBeenCalledExactlyOnceWith("hello\n");
    expect(err).not.toHaveBeenCalled();
  });

  test("stderr writes the line plus a newline to process.stderr", () => {
    const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    const err = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    defaultContext().stderr("oops");
    expect(err).toHaveBeenCalledExactlyOnceWith("oops\n");
    expect(out).not.toHaveBeenCalled();
  });
});

describe("install bin entry point", () => {
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;

  afterEach(() => {
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
    vi.restoreAllMocks();
    vi.resetModules();
  });

  test("--help prints usage to stdout and exits 0", async () => {
    const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    process.argv = ["node", "bin", "--help"];
    process.exitCode = undefined;
    vi.resetModules();
    await import("../src/install/bin.js");
    expect(process.exitCode).toBe(0);
    const written = out.mock.calls.map(([chunk]) => String(chunk)).join("");
    expect(written).toContain("usage: m3l-themes install");
  });
});
