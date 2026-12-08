import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkGhosttyContrast,
  parseGhosttyTheme,
} from "../bin/lib/ghostty-contrast.mjs";
import { renderItermColors } from "../src/iterm2/preset.js";
import { renderIcls } from "../src/jetbrains/scheme.js";

const repoRoot = path.resolve(import.meta.dirname, "..");
const script = path.join(repoRoot, "bin", "check-contrast.mjs");

describe("parseGhosttyTheme", () => {
  it("reads palette entries and options, skipping comments and blank lines", () => {
    const text = [
      "# a comment",
      "",
      "palette = 0=#1A1617",
      "palette=15=#ece6e8",
      "background = #fefcfd",
      "",
    ].join("\r\n");
    expect(parseGhosttyTheme(text)).toEqual({
      "palette.0": "#1a1617",
      "palette.15": "#ece6e8",
      background: "#fefcfd",
    });
  });

  it.each([
    ["not a line", /not "option = value"/],
    ["palette = 1=red", /palette value is not N=#rrggbb/],
    ["background = cell-foreground", /background is not #rrggbb/],
    ["background = #000000\nbackground = #ffffff", /background is set twice/],
  ])("throws on %j", (text, message) => {
    expect(() => parseGhosttyTheme(text)).toThrow(message);
  });
});

describe("checkGhosttyContrast", () => {
  const theme = {
    background: "#ffffff",
    foreground: "#000000",
    dim: "#cccccc",
  };

  it("checks each pair in its themes and flags one below 4.5:1", () => {
    const results = checkGhosttyContrast({ light: theme, dark: theme }, [
      { fg: "foreground", bg: "background" },
      { fg: "dim", bg: "background", themes: ["dark"] },
    ]);
    expect(results.map((r) => [r.theme, r.fg, r.pass])).toEqual([
      ["light", "foreground", true],
      ["dark", "foreground", true],
      ["dark", "dim", false],
    ]);
  });

  it("throws when a pair names an option the theme lacks", () => {
    expect(() =>
      checkGhosttyContrast({ light: theme, dark: theme }, [
        { fg: "cursor-text", bg: "background" },
      ]),
    ).toThrow(/cursor-text/);
  });
});

describe("bin/check-contrast.mjs on the Ghostty themes", () => {
  /** A --dist with a passing workbench and Zed family, and Ghostty files from `ghostty`. */
  async function withDist(
    ghostty: string | undefined,
    pairs: string,
    body: (dir: string) => void,
  ) {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-ghostty-dist-"));
    try {
      await mkdir(path.join(dir, "themes", "vscode"), { recursive: true });
      await mkdir(path.join(dir, "vscode"), { recursive: true });
      await mkdir(path.join(dir, "ghostty"), { recursive: true });
      for (const variant of ["light", "dark"]) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({
            colors: { a: "#000000", b: "#ffffff" },
            tokenColors: [],
          }),
        );
      }
      await writeFile(
        path.join(dir, "vscode", "workbench-colors.js"),
        'export const TEXT_PAIRS = [{ fg: "a", bg: ["b"] }];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n',
      );
      await writeFile(
        path.join(dir, "ghostty", "theme.js"),
        `export const GHOSTTY_TEXT_PAIRS = ${pairs};\n`,
      );
      // A passing iTerm2 preset, so the iTerm2 check that runs after the
      // Ghostty one does not stop the script.
      await mkdir(path.join(dir, "iterm2"), { recursive: true });
      await mkdir(path.join(dir, "themes", "iterm2"), { recursive: true });
      await writeFile(
        path.join(dir, "iterm2", "preset.js"),
        'export const ITERM2_TEXT_PAIRS = [{ fg: "Foreground Color", bg: "Background Color" }];\n',
      );
      for (const variant of ["light", "dark"]) {
        await writeFile(
          path.join(dir, "themes", "iterm2", `m3l-${variant}.itermcolors`),
          renderItermColors({
            "Foreground Color": "#000000",
            "Background Color": "#ffffff",
          }),
        );
      }
      // A passing Zed theme family, so the Zed check after the iTerm2 one
      // does not stop the script.
      await mkdir(path.join(dir, "zed"), { recursive: true });
      await mkdir(path.join(dir, "themes", "zed"), { recursive: true });
      await writeFile(
        path.join(dir, "zed", "theme.js"),
        'export const ZED_TEXT_PAIRS = [{ fg: "a", bg: ["b"] }];\n',
      );
      const zedStyle = { a: "#000000", b: "#ffffff" };
      await writeFile(
        path.join(dir, "themes", "zed", "m3l.json"),
        JSON.stringify({
          themes: [
            { appearance: "light", style: zedStyle },
            { appearance: "dark", style: zedStyle },
          ],
        }),
      );
      // A passing JetBrains scheme, so the JetBrains check that runs after
      // this one does not stop the script.
      await mkdir(path.join(dir, "jetbrains"), { recursive: true });
      await mkdir(path.join(dir, "themes", "jetbrains"), { recursive: true });
      await writeFile(
        path.join(dir, "jetbrains", "scheme.js"),
        'export const JETBRAINS_TEXT_PAIRS = [{ fg: "TEXT.FOREGROUND", bg: "TEXT.BACKGROUND" }];\n',
      );
      for (const variant of ["light", "dark"]) {
        await writeFile(
          path.join(dir, "themes", "jetbrains", `m3l-${variant}.icls`),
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
      if (ghostty !== undefined) {
        await mkdir(path.join(dir, "themes", "ghostty"), { recursive: true });
        for (const variant of ["light", "dark"]) {
          await writeFile(
            path.join(dir, "themes", "ghostty", `m3l-${variant}`),
            ghostty,
          );
        }
      }
      // A passing Windows Terminal build, because that check runs last.
      await mkdir(path.join(dir, "themes", "windows-terminal"), {
        recursive: true,
      });
      await mkdir(path.join(dir, "windows-terminal"), { recursive: true });
      await writeFile(
        path.join(dir, "themes", "windows-terminal", "m3l.json"),
        JSON.stringify({
          schemes: ["M3L Light", "M3L Dark"].map((name) => ({
            name,
            foreground: "#000000",
            background: "#ffffff",
          })),
        }),
      );
      await writeFile(
        path.join(dir, "windows-terminal", "scheme.js"),
        'export const WINDOWS_TERMINAL_TEXT_PAIRS = [{ fg: "foreground", bg: ["background"] }];\n' +
          'export const windowsTerminalSchemeName = (v) => v === "light" ? "M3L Light" : "M3L Dark";\n',
      );
      body(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  const run = (dir: string) =>
    spawnSync(process.execPath, [script, "--dist", dir], { encoding: "utf8" });
  const PAIR = '[{ fg: "palette.1", bg: "background" }]';

  it("passes and reports the Ghostty pairs", async () => {
    await withDist(
      "palette = 1=#000000\nbackground = #ffffff\n",
      PAIR,
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(0);
        expect(result.stdout).toMatch(/ok ghostty: all 2 pairs/);
      },
    );
  });

  it("exits 1 and names the Ghostty pair below the floor", async () => {
    await withDist(
      "palette = 1=#eeeeee\nbackground = #ffffff\n",
      PAIR,
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(1);
        expect(result.stderr).toMatch(/ghostty: 2 of 2 pairs/);
        expect(result.stderr).toMatch(/light palette\.1 on background/);
      },
    );
  });

  it("exits 2 and says to build first when the Ghostty themes are missing", async () => {
    await withDist(undefined, PAIR, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
    });
  });

  it("exits 2 when GHOSTTY_TEXT_PAIRS is empty", async () => {
    await withDist("background = #ffffff\n", "[]", (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/no Ghostty text pairs/);
    });
  });

  it("exits 2 when the built module has no GHOSTTY_TEXT_PAIRS array", async () => {
    await withDist("background = #ffffff\n", "null", (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/does not export GHOSTTY_TEXT_PAIRS/);
    });
  });

  it("exits 2 when a pair names an option the theme lacks", async () => {
    await withDist("background = #ffffff\n", PAIR, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/palette\.1/);
    });
  });
});
