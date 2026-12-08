import { join } from "node:path";

import { afterEach, describe, expect, test } from "vitest";

import { run } from "../src/install/cli.js";
import { makeSandbox, type Sandbox } from "./helpers/install-sandbox.js";

let sb: Sandbox | undefined;
afterEach(async () => {
  await sb?.cleanup();
  sb = undefined;
});

describe("usage errors exit 2", () => {
  test.each([
    ["no command", []],
    ["unknown command", ["frobnicate"]],
    ["missing terminal", ["install"]],
    ["unknown terminal", ["install", "kitty"]],
    ["unknown flag", ["install", "ghostty", "--bogus"]],
    ["light and dark", ["install", "ghostty", "--light", "--dark"]],
    ["both and light", ["install", "ghostty", "--both", "--light"]],
    ["dark and both", ["install", "ghostty", "--dark", "--both"]],
  ])("%s", async (_name, argv) => {
    sb = await makeSandbox("linux");
    const code = await run(argv, sb.ctx());
    expect(code).toBe(2);
    expect(sb.stdout).toEqual([]);
    expect(sb.stderr.join("\n")).toMatch(/usage/i);
    expect(sb.stderr.length).toBeGreaterThan(1);
    expect(await sb.snapshot()).toEqual(new Map([["home/", ""]]));
  });
});

describe("help", () => {
  test.each([["--help"], ["-h"]])(
    "%s prints usage to stdout, exit 0",
    async (flag) => {
      sb = await makeSandbox("linux");
      const code = await run([flag], sb.ctx());
      expect(code).toBe(0);
      expect(sb.stderr).toEqual([]);
      const text = sb.stdout.join("\n");
      expect(text).toContain("m3l-themes install");
      expect(text).toContain("ghostty");
      expect(text).toContain("iterm2");
      expect(text).toContain("windows-terminal");
      expect(text).toContain("--dry-run");
    },
  );
});

describe("unsupported platforms exit 1", () => {
  test.each([
    ["ghostty", "win32", "Ghostty install supports macOS and Linux"],
    ["ghostty", "freebsd", "Ghostty install supports macOS and Linux"],
    ["iterm2", "linux", "iTerm2 install supports macOS only"],
    ["iterm2", "win32", "iTerm2 install supports macOS only"],
    [
      "windows-terminal",
      "darwin",
      "Windows Terminal install supports Windows only",
    ],
    [
      "windows-terminal",
      "linux",
      "Windows Terminal install supports Windows only",
    ],
  ] as const)("%s on %s", async (terminal, platform, message) => {
    sb = await makeSandbox(platform, { LOCALAPPDATA: "C:\\unused" });
    const code = await run(["install", terminal], sb.ctx());
    expect(code).toBe(1);
    expect(sb.stderr.join("\n")).toContain(message);
    expect(sb.stdout).toEqual([]);
    expect(await sb.snapshot()).toEqual(new Map([["home/", ""]]));
  });
});

describe("missing asset exits 1", () => {
  test("names the missing file and writes nothing", async () => {
    sb = await makeSandbox("linux");
    const empty = join(sb.root, "no-assets");
    const code = await run(
      ["install", "ghostty"],
      sb.ctx({ assetsDir: empty }),
    );
    expect(code).toBe(1);
    expect(sb.stderr.join("\n")).toContain("m3l-");
    const snap = await sb.snapshot();
    expect([...snap.keys()].filter((k) => k.includes("ghostty"))).toEqual([]);
  });
});
