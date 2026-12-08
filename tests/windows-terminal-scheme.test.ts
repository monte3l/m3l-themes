import { readFile } from "node:fs/promises";
import type {
  BuildHookOptions,
  Resolver,
  TokenNormalized,
  TokenNormalizedSet,
} from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, expectTypeOf, it, vi } from "vitest";
import { checkWorkbenchContrast } from "../bin/lib/workbench-contrast.mjs";
import { windowsTerminalThemePlugin } from "../src/windows-terminal/plugin.js";
import {
  WINDOWS_TERMINAL_COLORS,
  WINDOWS_TERMINAL_TEXT_PAIRS,
  buildWindowsTerminalFragment,
  buildWindowsTerminalScheme,
  windowsTerminalSchemeName,
  type WindowsTerminalProperty,
  type WindowsTerminalScheme,
} from "../src/windows-terminal/scheme.js";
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

/** The 20 colour properties, hand-pinned from the contract, in order. */
const EXPECTED_COLORS: readonly (readonly [WindowsTerminalProperty, string])[] =
  [
    ["background", "terminal.background"],
    ["foreground", "terminal.foreground"],
    ["cursorColor", "terminalCursor.foreground"],
    ["selectionBackground", "terminal.selectionBackground"],
    ["black", "terminal.ansiBlack"],
    ["red", "terminal.ansiRed"],
    ["green", "terminal.ansiGreen"],
    ["yellow", "terminal.ansiYellow"],
    ["blue", "terminal.ansiBlue"],
    ["purple", "terminal.ansiMagenta"],
    ["cyan", "terminal.ansiCyan"],
    ["white", "terminal.ansiWhite"],
    ["brightBlack", "terminal.ansiBrightBlack"],
    ["brightRed", "terminal.ansiBrightRed"],
    ["brightGreen", "terminal.ansiBrightGreen"],
    ["brightYellow", "terminal.ansiBrightYellow"],
    ["brightBlue", "terminal.ansiBrightBlue"],
    ["brightPurple", "terminal.ansiBrightMagenta"],
    ["brightCyan", "terminal.ansiBrightCyan"],
    ["brightWhite", "terminal.ansiBrightWhite"],
  ];

const PROPERTIES = EXPECTED_COLORS.map(([property]) => property);

const ANSI_PROPERTIES = PROPERTIES.slice(4);

describe("WINDOWS_TERMINAL_COLORS", () => {
  it("maps the 20 scheme properties to workbench keys in the contract order", () => {
    expect(
      WINDOWS_TERMINAL_COLORS.map((c) => [c.property, c.key] as const),
    ).toEqual(EXPECTED_COLORS);
  });

  it("reads only keys that WORKBENCH_COLORS sets", () => {
    for (const { key } of WINDOWS_TERMINAL_COLORS) {
      expect(Object.hasOwn(WORKBENCH_COLORS, key), key).toBe(true);
    }
  });

  it("has a property type that is the union of the 20 names", () => {
    expectTypeOf<WindowsTerminalProperty>().toEqualTypeOf<
      (typeof PROPERTIES)[number]
    >();
    expectTypeOf<WindowsTerminalScheme["name"]>().toEqualTypeOf<string>();
    expectTypeOf<
      WindowsTerminalScheme["cursorColor"]
    >().toEqualTypeOf<string>();
  });
});

describe("WINDOWS_TERMINAL_TEXT_PAIRS", () => {
  it("names only scheme properties, each background a single property", () => {
    const properties = new Set<string>(PROPERTIES);
    for (const pair of WINDOWS_TERMINAL_TEXT_PAIRS) {
      expect(properties.has(pair.fg), pair.fg).toBe(true);
      expect(pair.bg, pair.fg).toHaveLength(1);
      expect(properties.has(pair.bg[0]), pair.bg[0]).toBe(true);
    }
  });

  it("checks every ANSI slot in each theme, on the background or under the foreground", () => {
    for (const theme of THEME_VARIANTS) {
      const inTheme = WINDOWS_TERMINAL_TEXT_PAIRS.filter(
        (p) => p.themes === undefined || p.themes.includes(theme),
      );
      for (const slot of ANSI_PROPERTIES) {
        const covered = inTheme.some(
          (p) =>
            (p.fg === slot && p.bg[0] === "background") ||
            (p.fg === "foreground" && p.bg[0] === slot),
        );
        expect(covered, `${theme} ${slot}`).toBe(true);
      }
    }
  });

  it("keeps the selected text on the foreground colour in both themes", () => {
    for (const theme of THEME_VARIANTS) {
      expect(
        WINDOWS_TERMINAL_TEXT_PAIRS.some(
          (p) =>
            p.fg === "foreground" &&
            p.bg[0] === "selectionBackground" &&
            (p.themes === undefined || p.themes.includes(theme)),
        ),
        theme,
      ).toBe(true);
    }
  });

  it("has no cursor pair, because a scheme has no cursor text colour", () => {
    for (const pair of WINDOWS_TERMINAL_TEXT_PAIRS) {
      expect(pair.fg).not.toBe("cursorColor");
      expect(pair.bg[0]).not.toBe("cursorColor");
    }
  });
});

describe("windowsTerminalSchemeName", () => {
  it("names the schemes M3L Light and M3L Dark", () => {
    expect(windowsTerminalSchemeName("light")).toBe("M3L Light");
    expect(windowsTerminalSchemeName("dark")).toBe("M3L Dark");
  });
});

describe("buildWindowsTerminalScheme", () => {
  const palette = greyPalette({
    "color.surface.default": "#fefcfd",
    "color.text.primary": "#1a1617",
    "color.accent.default": "#692746",
  });

  it("writes name first, then the 20 properties in table order", () => {
    const scheme = buildWindowsTerminalScheme(palette, "light");
    expect(Object.keys(scheme)).toEqual(["name", ...PROPERTIES]);
    expect(scheme.name).toBe("M3L Light");
    expect(scheme.background).toBe("#fefcfd");
    expect(scheme.foreground).toBe("#1a1617");
    expect(scheme.cursorColor).toBe("#692746");
  });

  it("composites a translucent colour over the background", () => {
    // #692746 at alpha 0x47 over #fefcfd, a byte at a time.
    const alpha = 0x47 / 255;
    const mix = (f: number, b: number): string =>
      Math.round(alpha * f + (1 - alpha) * b)
        .toString(16)
        .padStart(2, "0");
    const expected = `#${mix(0x69, 0xfe)}${mix(0x27, 0xfc)}${mix(0x46, 0xfd)}`;
    expect(
      buildWindowsTerminalScheme(palette, "light").selectionBackground,
    ).toBe(expected);
  });

  it.each(THEME_VARIANTS)("writes only opaque lowercase #rrggbb in %s", (v) => {
    const scheme = buildWindowsTerminalScheme(palette, v);
    for (const property of PROPERTIES) {
      expect(scheme[property], property).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("throws naming the property when the background is translucent", () => {
    const translucent = { ...palette, "color.surface.default": "#fefcfd80" };
    expect(() => buildWindowsTerminalScheme(translucent, "light")).toThrow(
      /background/,
    );
  });

  it("names the token when the palette lacks one", () => {
    const { ["color.text.primary"]: _omitted, ...partial } = palette;
    expect(() => buildWindowsTerminalScheme(partial, "light")).toThrow(
      /color\.text\.primary/,
    );
  });
});

describe("buildWindowsTerminalFragment", () => {
  it("is the schemes object as two-space JSON with a trailing newline", () => {
    const palette = greyPalette({});
    const schemes = THEME_VARIANTS.map((v) =>
      buildWindowsTerminalScheme(palette, v),
    );
    const text = buildWindowsTerminalFragment(schemes);
    expect(text).toBe(`${JSON.stringify({ schemes }, null, 2)}\n`);
    expect(text.endsWith("}\n")).toBe(true);
    expect(JSON.parse(text)).toEqual({ schemes });
  });
});

function color(id: string, hex: string): TokenNormalized {
  return {
    id,
    $type: "color",
    $value: { colorSpace: "srgb", components: [0, 0, 0], hex, alpha: 1 },
  } as unknown as TokenNormalized;
}

describe("windowsTerminalThemePlugin", () => {
  it("writes one windows-terminal/m3l.json from the light then dark resolution", () => {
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
    const plugin = windowsTerminalThemePlugin();
    expect(plugin.name).toBe("m3l-windows-terminal-theme");
    void plugin.build?.(options);
    expect(apply.mock.calls.map(([input]) => input)).toEqual([
      { theme: "light" },
      { theme: "dark" },
    ]);
    expect(written.map((w) => w.filename)).toEqual([
      "windows-terminal/m3l.json",
    ]);
    const parsed = JSON.parse(String(written[0]?.contents)) as {
      schemes: WindowsTerminalScheme[];
    };
    expect(parsed.schemes.map((s) => s.name)).toEqual([
      "M3L Light",
      "M3L Dark",
    ]);
    expect(parsed.schemes[0]?.background).toBe("#fefcfd");
    expect(parsed.schemes[1]?.background).toBe("#120e10");
  });
});

describe("the Windows Terminal schemes from the vendored tokens", () => {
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

  const build = (variant: ThemeVariant): WindowsTerminalScheme =>
    buildWindowsTerminalScheme(
      paletteFromTokens(resolver.apply({ theme: variant })),
      variant,
    );

  /** Hand-pinned from the contract, which matches decision 0004. */
  const EXPECTED: Readonly<
    Record<ThemeVariant, Readonly<Record<WindowsTerminalProperty, string>>>
  > = {
    light: {
      background: "#fefcfd",
      foreground: "#1a1617",
      cursorColor: "#692746",
      selectionBackground: "#d5c1ca",
      black: "#1a1617",
      red: "#963730",
      green: "#086d31",
      yellow: "#7d4f0a",
      blue: "#065da0",
      purple: "#692746",
      cyan: "#00686e",
      white: "#cdc5c8",
      brightBlack: "#6f6669",
      brightRed: "#782a25",
      brightGreen: "#005725",
      brightYellow: "#643e07",
      brightBlue: "#054980",
      brightPurple: "#4f1a33",
      brightCyan: "#005357",
      brightWhite: "#ece6e8",
    },
    dark: {
      background: "#120e10",
      foreground: "#faf5f7",
      cursorColor: "#d1789e",
      selectionBackground: "#472c38",
      black: "#3d3638",
      red: "#fda297",
      green: "#89d298",
      yellow: "#ebb16c",
      blue: "#8ac3fe",
      purple: "#d1789e",
      cyan: "#88cccd",
      white: "#cdc5c8",
      brightBlack: "#aba2a5",
      brightRed: "#ffc1b9",
      brightGreen: "#aee2b7",
      brightYellow: "#f5ca9a",
      brightBlue: "#b1d7ff",
      brightPurple: "#e799b9",
      brightCyan: "#afdddc",
      brightWhite: "#faf5f7",
    },
  };

  it.each(THEME_VARIANTS)("%s matches the decision 0004 palette", (variant) => {
    const { name, ...colors } = build(variant);
    expect(name).toBe(windowsTerminalSchemeName(variant));
    expect(colors).toEqual(EXPECTED[variant]);
  });

  it("equals the committed windows-terminal/m3l.json (pnpm build, then copy dist/themes/windows-terminal/m3l.json)", async () => {
    const committed = await readFile(
      new URL("windows-terminal/m3l.json", repoRoot),
      "utf8",
    );
    expect(committed).toBe(
      buildWindowsTerminalFragment([build("light"), build("dark")]),
    );
  });

  it("passes 4.5:1 on every text pair in both themes", () => {
    const strip = ({
      name: _name,
      ...colors
    }: WindowsTerminalScheme): Record<string, string> => colors;
    const results = checkWorkbenchContrast(
      { light: strip(build("light")), dark: strip(build("dark")) },
      WINDOWS_TERMINAL_TEXT_PAIRS,
    );
    expect(results.filter((r) => !r.pass)).toEqual([]);
    expect(results.length).toBeGreaterThan(0);
  });
});
