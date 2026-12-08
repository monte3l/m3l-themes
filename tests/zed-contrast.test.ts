import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Resolver } from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it } from "vitest";
import {
  checkZedContrast,
  parseZedThemeFamily,
} from "../bin/lib/zed-contrast.mjs";
import { renderItermColors } from "../src/iterm2/preset.js";
import { renderIcls } from "../src/jetbrains/scheme.js";
import { paletteFromTokens } from "../src/vscode/palette.js";
import { ZED_TEXT_PAIRS, buildZedThemeFamily } from "../src/zed/theme.js";

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

/** A theme family document with the given themes. */
function family(themes: unknown): string {
  return JSON.stringify({ name: "M3L", themes });
}

const style = {
  background: "#FFFFFF",
  text: "#000000",
  players: [
    { cursor: "#111111", background: "#222222", selection: "#33333347" },
  ],
  syntax: { keyword: { color: "#444444" } },
};

describe("parseZedThemeFamily", () => {
  it("flattens styles, players and syntax per appearance, lowercased", () => {
    const text = family([
      { name: "L", appearance: "light", style },
      { name: "D", appearance: "dark", style: { text: "#ffffff" } },
    ]);
    expect(parseZedThemeFamily(text)).toEqual({
      light: {
        background: "#ffffff",
        text: "#000000",
        "players.0.cursor": "#111111",
        "players.0.background": "#222222",
        "players.0.selection": "#33333347",
        "syntax.keyword": "#444444",
      },
      dark: { text: "#ffffff" },
    });
  });

  it("accepts the themes in either order", () => {
    const text = family([
      { appearance: "dark", style: { text: "#ffffff" } },
      { appearance: "light", style: { text: "#000000" } },
    ]);
    expect(Object.keys(parseZedThemeFamily(text)).sort()).toEqual([
      "dark",
      "light",
    ]);
  });

  const ok = { appearance: "dark", style: { text: "#ffffff" } };
  it.each([
    ["themes is not an array", JSON.stringify({ themes: {} }), /themes/],
    [
      "a colour is not hex",
      family([{ appearance: "light", style: { text: "red" } }, ok]),
      /text/,
    ],
    [
      "a syntax colour is not hex",
      family([
        { appearance: "light", style: { syntax: { tag: { color: "#12" } } } },
        ok,
      ]),
      /syntax\.tag/,
    ],
    [
      "a player colour is not hex",
      family([
        { appearance: "light", style: { players: [{ cursor: "blue" }] } },
        ok,
      ]),
      /players\.0\.cursor/,
    ],
    [
      "an appearance is unknown",
      family([{ appearance: "sepia", style: {} }, ok]),
      /sepia/,
    ],
    [
      "an appearance is repeated",
      family([
        { appearance: "dark", style: {} },
        { appearance: "dark", style: {} },
      ]),
      /dark/,
    ],
    [
      "an appearance is missing",
      family([{ appearance: "dark", style: {} }]),
      /light/,
    ],
  ])("throws when %s", (_name, text, message) => {
    expect(() => parseZedThemeFamily(text)).toThrow(message);
  });
});

describe("checkZedContrast", () => {
  const theme = {
    background: "#ffffff",
    text: "#000000",
    faint: "#cccccc",
  };

  it("checks each pair in its themes and flags one below 4.5:1", () => {
    const results = checkZedContrast({ light: theme, dark: theme }, [
      { fg: "text", bg: ["background"] },
      { fg: "faint", bg: ["background"], themes: ["dark"] },
    ]);
    expect(results.map((r) => [r.theme, r.fg, r.pass])).toEqual([
      ["light", "text", true],
      ["dark", "text", true],
      ["dark", "faint", false],
    ]);
  });

  it("throws when a pair names a colour the theme lacks", () => {
    expect(() =>
      checkZedContrast({ light: theme, dark: theme }, [
        { fg: "syntax.tag", bg: ["background"] },
      ]),
    ).toThrow(/syntax\.tag/);
  });
});

describe("ZED_TEXT_PAIRS on the vendored tokens", () => {
  let resolver: Resolver;

  beforeAll(async () => {
    const config = defineConfig(
      { tokens: [resolverFile.href] },
      { cwd: repoRoot },
    );
    const result = await parse(
      [{ filename: resolverFile, src: await readFile(resolverFile, "utf8") }],
      { config },
    );
    resolver = result.resolver;
  });

  it("passes 4.5:1 on every text pair in both themes", () => {
    const text = JSON.stringify(
      buildZedThemeFamily({
        light: paletteFromTokens(resolver.apply({ theme: "light" })),
        dark: paletteFromTokens(resolver.apply({ theme: "dark" })),
      }),
    );
    const results = checkZedContrast(parseZedThemeFamily(text), ZED_TEXT_PAIRS);
    expect(results.filter((r) => !r.pass)).toEqual([]);
    expect(results.length).toBeGreaterThan(0);
  });
});

describe("bin/check-contrast.mjs on the Zed themes", () => {
  const script = path.join(
    path.resolve(import.meta.dirname, ".."),
    "bin",
    "check-contrast.mjs",
  );

  /** A --dist with passing workbench and Ghostty parts, and Zed files from the arguments. */
  async function withDist(
    zed: string | undefined,
    pairs: string,
    body: (dir: string) => void,
  ) {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-zed-dist-"));
    try {
      await mkdir(path.join(dir, "themes", "vscode"), { recursive: true });
      await mkdir(path.join(dir, "themes", "ghostty"), { recursive: true });
      await mkdir(path.join(dir, "vscode"), { recursive: true });
      await mkdir(path.join(dir, "ghostty"), { recursive: true });
      await mkdir(path.join(dir, "zed"), { recursive: true });
      for (const variant of ["light", "dark"]) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({
            colors: { a: "#000000", b: "#ffffff" },
            tokenColors: [],
          }),
        );
        await writeFile(
          path.join(dir, "themes", "ghostty", `m3l-${variant}`),
          "palette = 1=#000000\nbackground = #ffffff\n",
        );
      }
      await writeFile(
        path.join(dir, "vscode", "workbench-colors.js"),
        'export const TEXT_PAIRS = [{ fg: "a", bg: ["b"] }];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n',
      );
      await writeFile(
        path.join(dir, "ghostty", "theme.js"),
        'export const GHOSTTY_TEXT_PAIRS = [{ fg: "palette.1", bg: "background" }];\n',
      );
      // A passing iTerm2 preset, because the iTerm2 check runs before Zed.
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
      await writeFile(
        path.join(dir, "zed", "theme.js"),
        `export const ZED_TEXT_PAIRS = ${pairs};\n`,
      );
      if (zed !== undefined) {
        await mkdir(path.join(dir, "themes", "zed"), { recursive: true });
        await writeFile(path.join(dir, "themes", "zed", "m3l.json"), zed);
      }
      // A passing Windows Terminal build, because that check runs after Zed.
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
      body(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  const run = (dir: string) =>
    spawnSync(process.execPath, [script, "--dist", dir], { encoding: "utf8" });
  const familyOf = (a: string): string =>
    JSON.stringify({
      themes: ["light", "dark"].map((appearance) => ({
        appearance,
        style: { a, b: "#ffffff" },
      })),
    });
  const PAIR = '[{ fg: "a", bg: ["b"] }]';

  it("passes and reports the Zed pairs", async () => {
    await withDist(familyOf("#000000"), PAIR, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/ok zed: all 2 pairs/);
    });
  });

  it("exits 1 and names the Zed pair below the floor", async () => {
    await withDist(familyOf("#eeeeee"), PAIR, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/zed: 2 of 2 pairs/);
      expect(result.stderr).toMatch(/light a on b/);
    });
  });

  it("exits 2 and says to build first when the Zed theme is missing", async () => {
    await withDist(undefined, PAIR, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
    });
  });

  it("exits 2 when ZED_TEXT_PAIRS is empty", async () => {
    await withDist(familyOf("#000000"), "[]", (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/no Zed text pairs/);
    });
  });

  it("exits 2 when the built module has no ZED_TEXT_PAIRS array", async () => {
    await withDist(familyOf("#000000"), "null", (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/does not export ZED_TEXT_PAIRS/);
    });
  });
});
