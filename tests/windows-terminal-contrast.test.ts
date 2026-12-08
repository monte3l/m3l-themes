import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderItermColors } from "../src/iterm2/preset.js";
import { renderIcls } from "../src/jetbrains/scheme.js";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const script = path.join(repoRoot, "bin", "check-contrast.mjs");

interface Scheme {
  readonly name: string;
  readonly foreground: string;
  readonly background: string;
}

const PASSING_LIGHT: Scheme = {
  name: "M3L Light",
  foreground: "#000000",
  background: "#ffffff",
};
const PASSING_DARK: Scheme = {
  name: "M3L Dark",
  foreground: "#ffffff",
  background: "#000000",
};

interface FakeDist {
  readonly schemes?: readonly Scheme[];
  readonly pairs?: readonly unknown[];
}

/** Runs the gate against a throwaway dist and removes it in the same call. */
async function runGate(fake: FakeDist): Promise<{
  status: number | null;
  stdout: string;
  stderr: string;
}> {
  const dist = await mkdtemp(path.join(tmpdir(), "m3l-wt-contrast-"));
  try {
    const colors = { fg: "#000000", bg: "#ffffff" };
    await mkdir(path.join(dist, "themes", "vscode"), { recursive: true });
    await mkdir(path.join(dist, "themes", "windows-terminal"), {
      recursive: true,
    });
    await mkdir(path.join(dist, "vscode"), { recursive: true });
    await mkdir(path.join(dist, "windows-terminal"), { recursive: true });
    await writeFile(path.join(dist, "package.json"), '{"type":"module"}');
    for (const variant of ["light", "dark"]) {
      await writeFile(
        path.join(dist, "themes", "vscode", `m3l-${variant}.json`),
        JSON.stringify({ colors, tokenColors: [] }),
      );
    }
    await writeFile(
      path.join(dist, "vscode", "workbench-colors.js"),
      `export const TEXT_PAIRS = [{ fg: "fg", bg: ["bg"] }];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n`,
    );
    await writeFile(
      path.join(dist, "themes", "windows-terminal", "m3l.json"),
      JSON.stringify({
        schemes: fake.schemes ?? [PASSING_LIGHT, PASSING_DARK],
      }),
    );
    await mkdir(path.join(dist, "themes", "ghostty"), { recursive: true });
    await mkdir(path.join(dist, "ghostty"), { recursive: true });
    for (const variant of ["light", "dark"]) {
      await writeFile(
        path.join(dist, "themes", "ghostty", `m3l-${variant}`),
        "palette = 1=#000000\nbackground = #ffffff\n",
      );
    }
    await writeFile(
      path.join(dist, "ghostty", "theme.js"),
      'export const GHOSTTY_TEXT_PAIRS = [{ fg: "palette.1", bg: "background" }];\n',
    );
    await mkdir(path.join(dist, "themes", "iterm2"), { recursive: true });
    await mkdir(path.join(dist, "iterm2"), { recursive: true });
    for (const variant of ["light", "dark"]) {
      await writeFile(
        path.join(dist, "themes", "iterm2", `m3l-${variant}.itermcolors`),
        renderItermColors({
          "Foreground Color": "#000000",
          "Background Color": "#ffffff",
        }),
      );
    }
    await writeFile(
      path.join(dist, "iterm2", "preset.js"),
      'export const ITERM2_TEXT_PAIRS = [{ fg: "Foreground Color", bg: "Background Color" }];\n',
    );
    await mkdir(path.join(dist, "themes", "zed"), { recursive: true });
    await mkdir(path.join(dist, "zed"), { recursive: true });
    const zedStyle = { a: "#000000", b: "#ffffff" };
    await writeFile(
      path.join(dist, "themes", "zed", "m3l.json"),
      JSON.stringify({
        themes: [
          { appearance: "light", style: zedStyle },
          { appearance: "dark", style: zedStyle },
        ],
      }),
    );
    await writeFile(
      path.join(dist, "zed", "theme.js"),
      'export const ZED_TEXT_PAIRS = [{ fg: "a", bg: ["b"] }];\n',
    );
    const pairs = fake.pairs ?? [{ fg: "foreground", bg: ["background"] }];
    await writeFile(
      path.join(dist, "windows-terminal", "scheme.js"),
      `export const WINDOWS_TERMINAL_TEXT_PAIRS = ${JSON.stringify(pairs)};\n` +
        `export const windowsTerminalSchemeName = (v) => v === "light" ? "M3L Light" : "M3L Dark";\n`,
    );
    // A passing JetBrains scheme, because that check runs after Windows Terminal.
    await mkdir(path.join(dist, "jetbrains"), { recursive: true });
    await mkdir(path.join(dist, "themes", "jetbrains"), { recursive: true });
    await writeFile(
      path.join(dist, "jetbrains", "scheme.js"),
      'export const JETBRAINS_TEXT_PAIRS = [{ fg: "TEXT.FOREGROUND", bg: "TEXT.BACKGROUND" }];\n',
    );
    for (const variant of ["light", "dark"]) {
      await writeFile(
        path.join(dist, "themes", "jetbrains", `m3l-${variant}.icls`),
        renderIcls({
          name: "x",
          parent: "Default",
          colors: {},
          attributes: {
            TEXT: { foreground: "#000000", background: "#ffffff" },
          },
        }),
      );
    }
    const result = spawnSync("node", [script, "--dist", dist], {
      encoding: "utf8",
    });
    return {
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
}

describe("bin/check-contrast.mjs Windows Terminal check", () => {
  it("passes and reports the windows-terminal set when every pair clears 4.5:1", async () => {
    const { status, stdout } = await runGate({});
    expect(status).toBe(0);
    expect(stdout).toMatch(/ok windows-terminal: all 2 pairs/);
  });

  it("exits 1 naming windows-terminal and the pair when a scheme pair is below 4.5:1", async () => {
    const { status, stderr } = await runGate({
      schemes: [
        { name: "M3L Light", foreground: "#777777", background: "#808080" },
        PASSING_DARK,
      ],
    });
    expect(status).toBe(1);
    expect(stderr).toMatch(/windows-terminal: 1 of 2 pairs are below 4\.5:1/);
    expect(stderr).toMatch(/light\s+foreground on background/);
  });

  it("exits 2 when m3l.json lacks the M3L Dark scheme", async () => {
    const { status, stderr } = await runGate({ schemes: [PASSING_LIGHT] });
    expect(status).toBe(2);
    expect(stderr).toMatch(/schemes named M3L Dark/);
  });

  it("exits 2 when there are no Windows Terminal text pairs", async () => {
    const { status, stderr } = await runGate({ pairs: [] });
    expect(status).toBe(2);
    expect(stderr).toMatch(/no Windows Terminal text pairs/);
  });
});
