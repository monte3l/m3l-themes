import { readFile } from "node:fs/promises";
import type {
  BuildHookOptions,
  Resolver,
  TokenNormalized,
  TokenNormalizedSet,
} from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  checkGhosttyContrast,
  parseGhosttyTheme,
} from "../bin/lib/ghostty-contrast.mjs";
import { ghosttyThemePlugin } from "../src/ghostty/plugin.js";
import {
  GHOSTTY_COLORS,
  GHOSTTY_TEXT_PAIRS,
  buildGhosttyTheme,
  ghosttyThemeName,
} from "../src/ghostty/theme.js";
import { paletteFromTokens } from "../src/vscode/palette.js";
import { THEME_VARIANTS, type ThemeVariant } from "../src/vscode/theme.js";
import { WORKBENCH_COLORS } from "../src/vscode/workbench-colors.js";
import { allReachableTokens } from "./helpers/workbench-tokens.js";

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

/** A palette with every reachable token grey, apart from the pinned ones. */
function greyPalette(pinned: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    allReachableTokens().map((id) => [id, pinned[id] ?? "#808080"]),
  );
}

describe("GHOSTTY_COLORS", () => {
  it("reads only keys that WORKBENCH_COLORS sets", () => {
    for (const { key } of GHOSTTY_COLORS) {
      expect(Object.hasOwn(WORKBENCH_COLORS, key), key).toBe(true);
    }
  });

  it("sets each option once: palette 0 to 15 and the six theme options", () => {
    const options = GHOSTTY_COLORS.map((c) => c.option);
    expect(new Set(options).size).toBe(options.length);
    expect(options).toEqual([
      ...Array.from({ length: 16 }, (_, i) => `palette.${i}`),
      "background",
      "foreground",
      "cursor-color",
      "cursor-text",
      "selection-background",
      "selection-foreground",
    ]);
  });
});

describe("GHOSTTY_TEXT_PAIRS", () => {
  it("names only options the theme sets", () => {
    const options = new Set(GHOSTTY_COLORS.map((c) => c.option));
    for (const pair of GHOSTTY_TEXT_PAIRS) {
      expect(options.has(pair.fg), pair.fg).toBe(true);
      expect(options.has(pair.bg), pair.bg).toBe(true);
    }
  });

  it("checks every ANSI slot in each theme, on the background or under the foreground", () => {
    for (const theme of THEME_VARIANTS) {
      const inTheme = GHOSTTY_TEXT_PAIRS.filter(
        (p) => p.themes === undefined || p.themes.includes(theme),
      );
      for (let slot = 0; slot < 16; slot += 1) {
        const option = `palette.${slot}`;
        const covered = inTheme.some(
          (p) =>
            (p.fg === option && p.bg === "background") ||
            (p.fg === "foreground" && p.bg === option),
        );
        expect(covered, `${theme} ${option}`).toBe(true);
      }
    }
  });
});

describe("ghosttyThemeName", () => {
  it("names the theme file m3l-<variant>", () => {
    expect(ghosttyThemeName("light")).toBe("m3l-light");
    expect(ghosttyThemeName("dark")).toBe("m3l-dark");
  });
});

describe("buildGhosttyTheme", () => {
  const palette = greyPalette({
    "color.surface.default": "#fefcfd",
    "color.text.primary": "#1a1617",
    "color.accent.default": "#692746",
  });

  it("writes a comment header, one line per option and a trailing newline", () => {
    const text = buildGhosttyTheme(palette, "light");
    const lines = text.split("\n");
    expect(lines[0]).toMatch(/^# m3l-light: /);
    expect(lines[1]).toMatch(/^# .*Do not edit\.$/);
    expect(lines.at(-1)).toBe("");
    expect(lines.slice(2, -1)).toHaveLength(GHOSTTY_COLORS.length);
    expect(text).toContain("palette = 0=#1a1617\n");
    expect(text).toContain("background = #fefcfd\n");
    expect(text).toContain("cursor-color = #692746\n");
  });

  it("composites a translucent colour over the background", () => {
    // #692746 at alpha 0x47 over #fefcfd, a byte at a time.
    const alpha = 0x47 / 255;
    const mix = (f: number, b: number): string =>
      Math.round(alpha * f + (1 - alpha) * b)
        .toString(16)
        .padStart(2, "0");
    const expected = `#${mix(0x69, 0xfe)}${mix(0x27, 0xfc)}${mix(0x46, 0xfd)}`;
    expect(buildGhosttyTheme(palette, "light")).toContain(
      `selection-background = ${expected}\n`,
    );
  });

  it("writes only opaque #rrggbb colours that parse back", () => {
    const parsed = parseGhosttyTheme(buildGhosttyTheme(palette, "dark"));
    expect(Object.keys(parsed)).toEqual(GHOSTTY_COLORS.map((c) => c.option));
  });

  it("throws when the background is translucent", () => {
    const translucent = { ...palette, "color.surface.default": "#fefcfd80" };
    expect(() => buildGhosttyTheme(translucent, "light")).toThrow(
      /background is #fefcfd80; it must be opaque/,
    );
  });

  it("names the token when the palette lacks one", () => {
    const { ["color.text.primary"]: _omitted, ...partial } = palette;
    expect(() => buildGhosttyTheme(partial, "light")).toThrow(
      /color\.text\.primary/,
    );
  });
});

function color(id: string, hex: string): TokenNormalized {
  return {
    id,
    $type: "color",
    $value: { colorSpace: "srgb", components: [0, 0, 0], hex, alpha: 1 },
  } as unknown as TokenNormalized;
}

describe("ghosttyThemePlugin", () => {
  it("writes ghostty/m3l-light and ghostty/m3l-dark from each resolved theme", () => {
    const sets: Record<string, TokenNormalizedSet> = {
      light: Object.fromEntries(
        allReachableTokens().map((id) => [id, color(id, "#fefcfd")]),
      ),
      dark: Object.fromEntries(
        allReachableTokens().map((id) => [id, color(id, "#120e10")]),
      ),
    };
    const written: { filename: string; contents: string | Buffer }[] = [];
    const apply = vi.fn((input: Record<string, string>) => {
      const set = sets[input["theme"] ?? ""];
      if (set === undefined) throw new Error("unknown theme");
      return set;
    });
    const options = {
      resolver: { apply } as unknown as Resolver,
      outputFile: (filename: string, contents: string | Buffer) => {
        written.push({ filename, contents });
      },
    } as unknown as BuildHookOptions;
    const plugin = ghosttyThemePlugin();
    expect(plugin.name).toBe("m3l-ghostty-theme");
    void plugin.build?.(options);
    expect(apply.mock.calls.map(([input]) => input)).toEqual([
      { theme: "light" },
      { theme: "dark" },
    ]);
    expect(written.map((w) => w.filename)).toEqual([
      "ghostty/m3l-light",
      "ghostty/m3l-dark",
    ]);
    expect(written[1]?.contents).toContain("background = #120e10\n");
  });
});

describe("the Ghostty themes from the vendored tokens", () => {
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

  const build = (variant: ThemeVariant): string =>
    buildGhosttyTheme(
      paletteFromTokens(resolver.apply({ theme: variant })),
      variant,
    );

  /** Hand-pinned from the decision 0004 Hex columns, palette 0 to 15. */
  const ANSI: Readonly<Record<ThemeVariant, readonly string[]>> = {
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

  it.each(THEME_VARIANTS)("%s matches the decision 0004 palette", (variant) => {
    const parsed = parseGhosttyTheme(build(variant));
    ANSI[variant].forEach((hex, slot) => {
      expect(parsed[`palette.${slot}`], `palette ${slot}`).toBe(hex);
    });
  });

  it.each(THEME_VARIANTS)(
    "%s equals the committed ghostty/ copy (pnpm build, then copy dist/themes/ghostty/)",
    async (variant) => {
      const committed = await readFile(
        new URL(`ghostty/${ghosttyThemeName(variant)}`, repoRoot),
        "utf8",
      );
      expect(committed).toBe(build(variant));
    },
  );

  it("passes 4.5:1 on every text pair in both themes", () => {
    const results = checkGhosttyContrast(
      {
        light: parseGhosttyTheme(build("light")),
        dark: parseGhosttyTheme(build("dark")),
      },
      GHOSTTY_TEXT_PAIRS,
    );
    expect(results.filter((r) => !r.pass)).toEqual([]);
    expect(results.length).toBeGreaterThan(0);
  });
});
