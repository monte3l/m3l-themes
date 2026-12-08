import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import type { BuildHookOptions } from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it } from "vitest";
import { TEXT_FLOOR, contrastRatio } from "../bin/lib/contrast.mjs";
import { parseItermColors } from "../bin/lib/iterm2-colors.mjs";
import { iterm2PresetPlugin } from "../src/iterm2/plugin.js";
import {
  ITERM2_COLORS,
  ITERM2_TEXT_PAIRS,
  buildItermPreset,
  itermPresetFileName,
  renderItermColors,
} from "../src/iterm2/preset.js";
import { renderIcls } from "../src/jetbrains/scheme.js";
import { THEME_VARIANTS, type ThemeVariant } from "../src/vscode/theme.js";

// Reads the vendored m3l-design copy (design/) and the committed presets in
// iterm2/ read-only; nothing is written.

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

/** The ANSI colours of decision 0004, copied from its tables by hand. */
const ADR_0004: Readonly<Record<ThemeVariant, readonly string[]>> = {
  light: [
    "#1a1617",
    "#963730",
    "#086d31",
    "#7d4f0a",
    "#065da0",
    "#692746",
    "#00686e",
    "#cdc5c8",
    "#6f6669",
    "#782a25",
    "#005725",
    "#643e07",
    "#054980",
    "#4f1a33",
    "#005357",
    "#ece6e8",
  ],
  dark: [
    "#3d3638",
    "#fda297",
    "#89d298",
    "#ebb16c",
    "#8ac3fe",
    "#d1789e",
    "#88cccd",
    "#cdc5c8",
    "#aba2a5",
    "#ffc1b9",
    "#aee2b7",
    "#f5ca9a",
    "#b1d7ff",
    "#e799b9",
    "#afdddc",
    "#faf5f7",
  ],
};

/** Background and foreground of decision 0004. */
const ADR_0004_BASE: Readonly<Record<ThemeVariant, readonly [string, string]>> =
  {
    light: ["#fefcfd", "#1a1617"],
    dark: ["#120e10", "#faf5f7"],
  };

/** A VS Code `colors` object with every key the presets read. */
function workbench(
  overrides: Record<string, string> = {},
): Record<string, string> {
  const colors: Record<string, string> = {};
  for (const source of Object.values(ITERM2_COLORS)) colors[source] = "#808080";
  colors["terminal.background"] = "#ffffff";
  return { ...colors, ...overrides };
}

/** Reads one colour back out of a rendered preset, as `#rrggbb`. */
function readBack(plist: string, key: string): string {
  const colors = parseItermColors(plist);
  const value = Object.hasOwn(colors, key) ? colors[key] : undefined;
  if (value === undefined) throw new Error(`no ${key} in the preset`);
  return value;
}

describe("buildItermPreset", () => {
  it("sets every iTerm2 key from its VS Code colour", () => {
    const preset = buildItermPreset(
      workbench({ "terminal.ansiRed": "#963730" }),
    );
    expect(Object.keys(preset)).toEqual(Object.keys(ITERM2_COLORS));
    expect(preset["Ansi 1 Color"]).toBe("#963730");
  });

  it("composites a translucent colour over the terminal background", () => {
    const preset = buildItermPreset(
      workbench({ "terminal.selectionBackground": "#00000080" }),
    );
    // 0x80 / 255 of black over white: round(127/255 * 255) = 127 = 0x7f.
    expect(preset["Selection Color"]).toBe("#7f7f7f");
  });

  it("lowercases what it reads", () => {
    expect(
      buildItermPreset(workbench({ "terminal.ansiBlue": "#065DA0" }))[
        "Ansi 4 Color"
      ],
    ).toBe("#065da0");
  });

  it("names the iTerm2 key when its VS Code colour is missing", () => {
    const colors = workbench();
    delete colors["terminal.ansiCyan"];
    expect(() => buildItermPreset(colors)).toThrow(
      /Ansi 6 Color reads VS Code colour terminal\.ansiCyan, which is not in the theme/,
    );
  });

  it("does not read an inherited key", () => {
    const colors = Object.create(workbench()) as Record<string, string>;
    expect(() => buildItermPreset(colors)).toThrow(/not in the theme/);
  });

  it("rejects a value that is not a hex colour", () => {
    expect(() =>
      buildItermPreset(workbench({ "terminal.ansiRed": "red" })),
    ).toThrow(TypeError);
  });

  it("rejects a translucent terminal background", () => {
    expect(() =>
      buildItermPreset(workbench({ "terminal.background": "#ffffff80" })),
    ).toThrow(/must be opaque/);
  });
});

describe("renderItermColors", () => {
  it("writes a plist with sorted keys and sRGB components", () => {
    const plist = renderItermColors({
      "Foreground Color": "#000000",
      "Background Color": "#FFFFFF",
    });
    expect(plist.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(
      true,
    );
    expect(plist.endsWith("</dict>\n</plist>\n")).toBe(true);
    expect(plist.indexOf("Background Color")).toBeLessThan(
      plist.indexOf("Foreground Color"),
    );
    expect(plist).toContain("<string>sRGB</string>");
    expect(readBack(plist, "Background Color")).toBe("#ffffff");
    expect(plist).toContain("<real>0</real>");
  });

  it("keeps six decimals, enough to read every byte back", () => {
    for (let byte = 0; byte < 256; byte += 1) {
      const hex = `#${byte.toString(16).padStart(2, "0").repeat(3)}`;
      expect(
        readBack(
          renderItermColors({ "Background Color": hex }),
          "Background Color",
        ),
      ).toBe(hex);
    }
  });

  it("escapes a key", () => {
    expect(renderItermColors({ "a<&>b": "#000000" })).toContain(
      "<key>a&lt;&amp;&gt;b</key>",
    );
  });

  it("rejects a translucent or malformed value", () => {
    expect(() => renderItermColors({ x: "#00000080" })).toThrow(
      /x is "#00000080", not an opaque #rrggbb/,
    );
    expect(() => renderItermColors({ x: "#000" })).toThrow(TypeError);
  });
});

describe("itermPresetFileName", () => {
  it("names each variant's file", () => {
    expect(itermPresetFileName("light")).toBe("m3l-light.itermcolors");
    expect(itermPresetFileName("dark")).toBe("m3l-dark.itermcolors");
  });
});

describe("ITERM2_TEXT_PAIRS", () => {
  it("checks every ANSI slot in both themes", () => {
    for (const theme of THEME_VARIANTS) {
      for (let n = 0; n < 16; n += 1) {
        const key = `Ansi ${n} Color`;
        const pairs = ITERM2_TEXT_PAIRS.filter(
          (p) => (p.fg === key || p.bg === key) && p.themes?.includes(theme),
        );
        expect(pairs, `${theme} ${key}`).toHaveLength(1);
      }
    }
  });

  it("names only keys the presets set", () => {
    for (const { fg, bg } of ITERM2_TEXT_PAIRS) {
      expect(Object.hasOwn(ITERM2_COLORS, fg), fg).toBe(true);
      expect(Object.hasOwn(ITERM2_COLORS, bg), bg).toBe(true);
    }
  });
});

describe("the iTerm2 presets built from the vendored tokens", () => {
  const built = new Map<string, string>();

  beforeAll(async () => {
    const config = defineConfig(
      { tokens: [resolverFile.href] },
      { cwd: repoRoot },
    );
    const { resolver } = await parse(
      [{ filename: resolverFile, src: await readFile(resolverFile, "utf8") }],
      { config },
    );
    const plugin = iterm2PresetPlugin();
    expect(plugin.name).toBe("m3l-iterm2-preset");
    const context = {
      resolver,
      outputFile: (filename: string, contents: string | Buffer) => {
        built.set(filename, String(contents));
      },
    } as unknown as BuildHookOptions;
    await plugin.build?.(context);
  });

  it("writes one preset per variant", () => {
    expect([...built.keys()]).toEqual(
      THEME_VARIANTS.map((v) => `iterm2/${itermPresetFileName(v)}`),
    );
  });

  describe.each(THEME_VARIANTS)("%s", (variant) => {
    const plist = (): string =>
      built.get(`iterm2/${itermPresetFileName(variant)}`) ?? "";

    it("carries the ANSI palette of decision 0004", () => {
      const ansi = ADR_0004[variant].map((_, n) =>
        readBack(plist(), `Ansi ${n} Color`),
      );
      expect(ansi).toEqual(ADR_0004[variant]);
      const [background, foreground] = ADR_0004_BASE[variant];
      expect(readBack(plist(), "Background Color")).toBe(background);
      expect(readBack(plist(), "Foreground Color")).toBe(foreground);
    });

    it("passes 4.5:1 on every text pair", () => {
      for (const pair of ITERM2_TEXT_PAIRS) {
        if (pair.themes !== undefined && !pair.themes.includes(variant))
          continue;
        const ratio = contrastRatio(
          readBack(plist(), pair.fg),
          readBack(plist(), pair.bg),
        );
        expect(ratio, `${pair.fg} on ${pair.bg}`).toBeGreaterThanOrEqual(
          TEXT_FLOOR,
        );
      }
    });

    it("matches the committed copy in iterm2/", async () => {
      const file = new URL(`iterm2/${itermPresetFileName(variant)}`, repoRoot);
      const committed = await readFile(file, "utf8");
      expect(
        committed,
        "iterm2/ is stale: run pnpm build, then copy dist/themes/iterm2/*.itermcolors to iterm2/",
      ).toBe(plist());
    });
  });
});

describe("parseItermColors", () => {
  it("reads back what renderItermColors writes, escaped keys included", () => {
    const preset = { "Ansi 1 Color": "#963730", "a<&>b": "#000000" };
    expect(parseItermColors(renderItermColors(preset))).toEqual(preset);
  });

  it("rejects a preset with no colour entries", () => {
    expect(() => parseItermColors("<plist></plist>")).toThrow(
      /no colour entries/,
    );
  });

  it.each([
    [
      "a non-sRGB entry",
      "<string>sRGB</string>",
      "<string>P3</string>",
      /not in the sRGB/,
    ],
    ["a translucent entry", "<real>1</real>", "<real>0.5</real>", /not opaque/],
    [
      "a component out of range",
      "<real>0.588235</real>",
      "<real>2</real>",
      /Red component in \[0, 1\]/,
    ],
  ])("rejects %s", (_, from, to, message) => {
    const plist = renderItermColors({ x: "#963730" }).replace(from, to);
    expect(() => parseItermColors(plist)).toThrow(message);
  });
});

describe("bin/check-contrast.mjs on the iTerm2 presets", () => {
  const script = fileURLToPath(new URL("bin/check-contrast.mjs", repoRoot));

  /** A built dist/ with passing VS Code fixtures and the given presets and pairs. */
  async function withDist(
    presets: Record<string, string> | undefined,
    pairs: string,
    body: (dir: string) => void,
  ): Promise<void> {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-iterm2-dist-"));
    try {
      for (const sub of [
        "themes/vscode",
        "vscode",
        "themes/iterm2",
        "iterm2",
      ]) {
        await mkdir(path.join(dir, sub), { recursive: true });
      }
      for (const variant of THEME_VARIANTS) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({
            colors: { fg: "#000000", bg: "#ffffff" },
            tokenColors: [],
          }),
        );
        if (presets !== undefined) {
          await writeFile(
            path.join(dir, "themes", "iterm2", itermPresetFileName(variant)),
            renderItermColors(presets),
          );
        }
      }
      await writeFile(
        path.join(dir, "vscode", "workbench-colors.js"),
        'export const TEXT_PAIRS = [{ fg: "fg", bg: ["bg"] }];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n',
      );
      await writeFile(path.join(dir, "iterm2", "preset.js"), pairs);
      // A passing Ghostty theme, because the Ghostty check runs first.
      await mkdir(path.join(dir, "ghostty"), { recursive: true });
      await mkdir(path.join(dir, "themes", "ghostty"), { recursive: true });
      await writeFile(
        path.join(dir, "ghostty", "theme.js"),
        'export const GHOSTTY_TEXT_PAIRS = [{ fg: "foreground", bg: "background" }];\n',
      );
      for (const variant of THEME_VARIANTS) {
        await writeFile(
          path.join(dir, "themes", "ghostty", `m3l-${variant}`),
          "foreground = #000000\nbackground = #ffffff\n",
        );
      }
      // A passing Zed family, because the Zed check runs after iTerm2.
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
  const onePair =
    'export const ITERM2_TEXT_PAIRS = [{ fg: "Foreground Color", bg: "Background Color" }, { fg: "Ansi 1 Color", bg: "Background Color", themes: ["dark"] }];\n';

  it("passes and reports the iterm2 set", async () => {
    await withDist(
      {
        "Foreground Color": "#000000",
        "Background Color": "#ffffff",
        "Ansi 1 Color": "#963730",
      },
      onePair,
      (dir) => {
        const result = run(dir);
        expect(result.stderr).toBe("");
        expect(result.status).toBe(0);
        expect(result.stdout).toMatch(/ok iterm2: all 3 pairs/);
      },
    );
  });

  it("exits 1 and names the failing preset pair", async () => {
    await withDist(
      {
        "Foreground Color": "#000000",
        "Background Color": "#ffffff",
        "Ansi 1 Color": "#eeeeee",
      },
      onePair,
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(1);
        expect(result.stderr).toMatch(/iterm2: 1 of 3 pairs/);
        expect(result.stderr).toMatch(
          /dark\s+Ansi 1 Color on Background Color/,
        );
      },
    );
  });

  it("exits 2 and says to build first when the presets are missing", async () => {
    await withDist(undefined, onePair, (dir) => {
      const result = run(dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
    });
  });

  it("exits 2 when the built ITERM2_TEXT_PAIRS is empty", async () => {
    await withDist(
      { "Foreground Color": "#000000", "Background Color": "#ffffff" },
      "export const ITERM2_TEXT_PAIRS = [];\n",
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(/exports no ITERM2_TEXT_PAIRS/);
      },
    );
  });

  it("exits 2 when a pair names a key the preset lacks", async () => {
    await withDist(
      { "Foreground Color": "#000000", "Background Color": "#ffffff" },
      onePair,
      (dir) => {
        const result = run(dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(/Ansi 1 Color is not in the theme/);
      },
    );
  });
});
