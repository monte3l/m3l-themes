import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type {
  BuildHookOptions,
  Resolver,
  TokenNormalized,
  TokenNormalizedSet,
} from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, expectTypeOf, it, vi } from "vitest";
import { parseZedThemeFamily } from "../bin/lib/zed-contrast.mjs";
import { zedThemePlugin } from "../src/zed/plugin.js";
import {
  ZED_COLORS,
  ZED_FAMILY_NAME,
  ZED_PLAYERS,
  ZED_SYNTAX,
  ZED_TEXT_PAIRS,
  ZED_THEME_FILE,
  ZED_UNSET_KEYS,
  buildZedTheme,
  buildZedThemeFamily,
  type ZedSource,
  type ZedTheme,
  type ZedThemeFamily,
} from "../src/zed/theme.js";
import { paletteFromTokens } from "../src/vscode/palette.js";
import { SYNTAX_ROLE_NAMES, SYNTAX_ROLE_TOKENS } from "../src/vscode/syntax.js";
import {
  THEME_VARIANTS,
  buildVscodeTheme,
  type ThemeVariant,
} from "../src/vscode/theme.js";
import { WORKBENCH_COLORS } from "../src/vscode/workbench-colors.js";
import { allReachableTokens } from "./helpers/workbench-tokens.js";

const repoRoot = new URL("../", import.meta.url);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

/** The 186 non-deprecated Zed style keys, in schema order. */
const STYLE_KEYS = JSON.parse(
  readFileSync(
    new URL("./helpers/zed-style-keys.json", import.meta.url),
    "utf8",
  ),
) as string[];

/** Every token id the Zed theme can read, workbench and syntax and players. */
function zedTokens(): string[] {
  const syntax = Object.values(SYNTAX_ROLE_TOKENS).flatMap((t) =>
    typeof t === "string" ? [t] : Object.values(t),
  );
  const status = ["info", "success", "warning", "danger"].map(
    (s) => `color.status.${s}.text`,
  );
  const surfaces = ["info", "success", "warning", "danger"].map(
    (s) => `color.status.${s}.surface`,
  );
  return [
    ...new Set([...allReachableTokens(), ...syntax, ...status, ...surfaces]),
  ];
}

/** A palette with every reachable token grey, apart from the pinned ones. */
function greyPalette(pinned: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    zedTokens().map((id) => [id, pinned[id] ?? "#808080"]),
  );
}

/** The pairs that apply in `theme`. */
const pairsIn = (theme: ThemeVariant) =>
  ZED_TEXT_PAIRS.filter(
    (p) => p.themes === undefined || p.themes.includes(theme),
  );

describe("ZED_COLORS and ZED_UNSET_KEYS", () => {
  it("together cover exactly the Zed style keys, with no overlap", () => {
    const colors = Object.keys(ZED_COLORS);
    expect(new Set([...colors, ...ZED_UNSET_KEYS])).toEqual(
      new Set(STYLE_KEYS),
    );
    expect(colors.length + ZED_UNSET_KEYS.length).toBe(STYLE_KEYS.length);
    for (const key of ZED_UNSET_KEYS) {
      expect(Object.hasOwn(ZED_COLORS, key), key).toBe(false);
    }
  });

  it("lists the ZED_COLORS keys in Zed schema order", () => {
    const unset = new Set(ZED_UNSET_KEYS);
    expect(Object.keys(ZED_COLORS)).toEqual(
      STYLE_KEYS.filter((k) => !unset.has(k)),
    );
  });

  it("leaves unset exactly the 16 vim mode colours, in schema order", () => {
    const modes = [
      "normal",
      "insert",
      "replace",
      "visual",
      "visual_line",
      "visual_block",
      "helix_normal",
      "helix_select",
    ];
    const expected = modes.flatMap((m) => [
      `vim.${m}.background`,
      `vim.${m}.foreground`,
    ]);
    expect(ZED_UNSET_KEYS).toHaveLength(16);
    expect(new Set(ZED_UNSET_KEYS)).toEqual(new Set(expected));
    expect(ZED_UNSET_KEYS).toEqual(
      STYLE_KEYS.filter((k) => expected.includes(k)),
    );
  });

  it("reads only keys that WORKBENCH_COLORS sets", () => {
    const sources: [string, ZedSource][] = [
      ...Object.entries(ZED_COLORS),
      ...ZED_PLAYERS.flatMap((p, i) =>
        (["cursor", "background", "selection"] as const).map(
          (f): [string, ZedSource] => [`players.${i}.${f}`, p[f]],
        ),
      ),
    ];
    for (const [zedKey, source] of sources) {
      if (typeof source === "string") {
        expect(Object.hasOwn(WORKBENCH_COLORS, source), zedKey).toBe(true);
      }
    }
  });
});

describe("ZED_PLAYERS", () => {
  it("has the local player then info, success, warning and danger", () => {
    expect(ZED_PLAYERS).toHaveLength(5);
    expect(ZED_PLAYERS[0]).toEqual({
      cursor: "editorCursor.foreground",
      background: "editorCursor.foreground",
      selection: "editor.selectionBackground",
    });
    const statuses = ["info", "success", "warning", "danger"];
    statuses.forEach((status, i) => {
      const token = `color.status.${status}.text`;
      expect(ZED_PLAYERS[i + 1]).toEqual({
        cursor: { color: token },
        background: { color: token },
        selection: { color: { token, alpha: { light: 0.11, dark: 0.17 } } },
      });
    });
  });
});

describe("ZED_SYNTAX", () => {
  it("maps only to syntax roles, and uses every role", () => {
    const roles: readonly string[] = SYNTAX_ROLE_NAMES;
    for (const [name, role] of Object.entries(ZED_SYNTAX)) {
      expect(roles.includes(role), name).toBe(true);
    }
    expect(new Set(Object.values(ZED_SYNTAX))).toEqual(new Set(roles));
    expect(SYNTAX_ROLE_NAMES).toHaveLength(9);
  });
});

describe("ZED_TEXT_PAIRS", () => {
  const known = new Set([
    ...Object.keys(ZED_COLORS),
    ...Object.keys(ZED_SYNTAX).map((n) => `syntax.${n}`),
    ...ZED_PLAYERS.flatMap((_, i) =>
      ["cursor", "background", "selection"].map(
        (f) => `players.${String(i)}.${f}`,
      ),
    ),
  ]);

  it("checks every syntax colour on every code highlight, over the active line too, and on every player selection", () => {
    const highlights = [
      "editor.highlighted_line.background",
      "editor.document_highlight.read_background",
      "editor.document_highlight.write_background",
      "editor.document_highlight.bracket_background",
      "editor.debugger_active_line.background",
      "search.match_background",
      "search.active_match_background",
    ];
    const stacks = [
      ...highlights.flatMap((key) => [
        ["editor.background", key],
        ["editor.background", "editor.active_line.background", key],
      ]),
      ...ZED_PLAYERS.map((_, i) => [
        "editor.background",
        `players.${String(i)}.selection`,
      ]),
    ];
    for (const name of Object.keys(ZED_SYNTAX)) {
      for (const stack of stacks) {
        expect(
          ZED_TEXT_PAIRS.some(
            (p) =>
              p.fg === `syntax.${name}` &&
              p.bg.join(" + ") === stack.join(" + "),
          ),
          `syntax.${name} on ${stack.join(" + ")}`,
        ).toBe(true);
      }
    }
  });

  it("names only keys the built theme has", () => {
    for (const pair of ZED_TEXT_PAIRS) {
      expect(known.has(pair.fg), pair.fg).toBe(true);
      for (const bg of pair.bg) expect(known.has(bg), bg).toBe(true);
    }
  });

  it("checks every syntax colour on the editor background", () => {
    for (const name of Object.keys(ZED_SYNTAX)) {
      const covered = ZED_TEXT_PAIRS.some(
        (p) =>
          p.fg === `syntax.${name}` &&
          p.bg.length === 1 &&
          p.bg[0] === "editor.background",
      );
      expect(covered, name).toBe(true);
    }
  });

  it("checks every ANSI slot in each theme, on the background or under the foreground", () => {
    const bases = [
      "red",
      "green",
      "yellow",
      "blue",
      "magenta",
      "cyan",
      "white",
      "black",
    ];
    const slots = [
      ...bases.map((c) => `terminal.ansi.${c}`),
      ...bases.map((c) => `terminal.ansi.bright_${c}`),
      ...bases.map((c) => `terminal.ansi.dim_${c}`),
    ];
    expect(slots).toHaveLength(24);
    for (const slot of slots) {
      expect(Object.hasOwn(ZED_COLORS, slot), slot).toBe(true);
    }
    for (const theme of THEME_VARIANTS) {
      const inTheme = pairsIn(theme);
      for (const slot of slots) {
        const covered = inTheme.some(
          (p) =>
            (p.fg === slot &&
              p.bg.length === 1 &&
              p.bg[0] === "terminal.background") ||
            (p.fg === "terminal.foreground" &&
              p.bg.length === 1 &&
              p.bg[0] === slot),
        );
        expect(covered, `${theme} ${slot}`).toBe(true);
      }
    }
  });
});

describe("constants", () => {
  it("names the file and the family", () => {
    expect(ZED_THEME_FILE).toBe("m3l.json");
    expect(ZED_FAMILY_NAME).toBe("M3L");
  });
});

describe("buildZedTheme", () => {
  const palette = greyPalette({
    "color.surface.default": "#fefcfd",
    "color.accent.default": "#692746",
    "color.accent.text": "#4f1a33",
    "color.status.info.text": "#065da0",
  });
  const theme = buildZedTheme(palette, "light");

  it("returns a ZedTheme named for the variant", () => {
    expectTypeOf(theme).toEqualTypeOf<ZedTheme>();
    expect(theme.name).toBe("M3L Light");
    expect(theme.appearance).toBe("light");
    expect(buildZedTheme(palette, "dark").name).toBe("M3L Dark");
  });

  it("orders style as the colours, then players, then syntax", () => {
    expect(Object.keys(theme.style)).toEqual([
      ...Object.keys(ZED_COLORS),
      "players",
      "syntax",
    ]);
  });

  it("resolves workbench-keyed colours through the palette", () => {
    expect(theme.style["editor.background"]).toBe("#fefcfd");
  });

  it("keeps a translucent colour as #rrggbbaa without compositing", () => {
    const players = theme.style["players"] as readonly {
      cursor: string;
      background: string;
      selection: string;
    }[];
    expect(players[0]?.selection).toBe("#692746" + "1c");
  });

  it("writes one player per ZED_PLAYERS entry, the first from the accent", () => {
    const players = theme.style["players"] as readonly {
      cursor: string;
      background: string;
      selection: string;
    }[];
    expect(players).toHaveLength(5);
    expect(players[0]?.cursor).toBe("#692746");
    expect(players[0]?.background).toBe("#692746");
  });

  it("resolves a token entry to the pinned token", () => {
    const players = theme.style["players"] as readonly {
      cursor: string;
      background: string;
      selection: string;
    }[];
    expect(players[1]).toEqual({
      cursor: "#065da0",
      background: "#065da0",
      selection: "#065da01c",
    });
  });

  it("writes one syntax entry per ZED_SYNTAX key, from the role colour", () => {
    const syntax = theme.style["syntax"] as Record<string, { color: string }>;
    expect(Object.keys(syntax)).toEqual(Object.keys(ZED_SYNTAX));
    expect(syntax["keyword"]).toEqual({ color: "#4f1a33" });
    expect(syntax["label"]).toEqual({ color: "#4f1a33" });
    expect(syntax["function"]).toEqual({ color: "#065da0" });
  });

  it("sets no font style or weight anywhere", () => {
    expect(JSON.stringify(theme)).not.toMatch(/font_style|font_weight/);
  });

  it("names the token when the palette lacks one", () => {
    const { ["color.accent.default"]: _omitted, ...partial } = palette;
    expect(() => buildZedTheme(partial, "light")).toThrow(
      /color\.accent\.default/,
    );
  });

  it("names the token when the palette lacks a syntax token", () => {
    const { ["color.accent.text"]: _omitted, ...partial } = palette;
    expect(() => buildZedTheme(partial, "light")).toThrow(
      /color\.accent\.text/,
    );
  });
});

describe("buildZedThemeFamily", () => {
  const light = greyPalette({ "color.surface.default": "#fefcfd" });
  const dark = greyPalette({ "color.surface.default": "#120e10" });
  const family = buildZedThemeFamily({ light, dark });

  it("names the family and lists light then dark", () => {
    expectTypeOf(family).toEqualTypeOf<ZedThemeFamily>();
    expect(family.$schema).toBe("https://zed.dev/schema/themes/v0.2.0.json");
    expect(family.name).toBe("M3L");
    expect(family.author).toBe("monte3l");
    expect(family.themes.map((t) => [t.name, t.appearance])).toEqual([
      ["M3L Light", "light"],
      ["M3L Dark", "dark"],
    ]);
    expect(family.themes[1]?.style["editor.background"]).toBe("#120e10");
  });
});

function color(id: string, hex: string): TokenNormalized {
  return {
    id,
    $type: "color",
    $value: { colorSpace: "srgb", components: [0, 0, 0], hex, alpha: 1 },
  } as unknown as TokenNormalized;
}

describe("zedThemePlugin", () => {
  it("writes one zed/m3l.json holding both themes", () => {
    const sets: Record<string, TokenNormalizedSet> = {
      light: Object.fromEntries(
        zedTokens().map((id) => [id, color(id, "#fefcfd")]),
      ),
      dark: Object.fromEntries(
        zedTokens().map((id) => [id, color(id, "#120e10")]),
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
    const plugin = zedThemePlugin();
    expect(plugin.name).toBe("m3l-zed-theme");
    void plugin.build?.(options);
    expect(apply.mock.calls.map(([input]) => input)).toEqual([
      { theme: "light" },
      { theme: "dark" },
    ]);
    expect(written.map((w) => w.filename)).toEqual(["zed/m3l.json"]);
    const text = String(written[0]?.contents);
    expect(text.endsWith("\n")).toBe(true);
    const parsed = JSON.parse(text) as ZedThemeFamily;
    expect(parsed.themes.map((t) => t.appearance)).toEqual(["light", "dark"]);
    expect(parseZedThemeFamily(text).dark["background"]).toBe("#120e10");
  });
});

describe("the Zed themes from the vendored tokens", () => {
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

  const palettes = () => ({
    light: paletteFromTokens(resolver.apply({ theme: "light" })),
    dark: paletteFromTokens(resolver.apply({ theme: "dark" })),
  });

  it.each([
    ["light", "#fefcfd"],
    ["dark", "#120e10"],
  ] as const)("%s editor.background is %s", (variant, hex) => {
    const theme = buildZedTheme(palettes()[variant], variant);
    expect(theme.style["editor.background"]).toBe(hex);
  });

  it.each(THEME_VARIANTS)(
    "%s terminal.ansi.red equals the VS Code terminal.ansiRed, dim_red too",
    (variant) => {
      const palette = palettes()[variant];
      const zed = buildZedTheme(palette, variant).style;
      const vscode = buildVscodeTheme(palette, variant).colors;
      expect(zed["terminal.ansi.red"]).toBe(vscode["terminal.ansiRed"]);
      expect(zed["terminal.ansi.dim_red"]).toBe(zed["terminal.ansi.red"]);
    },
  );

  it("equals the committed zed/m3l.json (pnpm build, then copy dist/themes/zed/m3l.json)", async () => {
    const committed = await readFile(
      new URL(`zed/${ZED_THEME_FILE}`, repoRoot),
      "utf8",
    );
    expect(committed).toBe(
      JSON.stringify(buildZedThemeFamily(palettes()), null, 2) + "\n",
    );
  });
});
