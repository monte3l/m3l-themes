import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import type { BuildHookOptions, Resolver } from "@terrazzo/parser";
import { defineConfig, parse } from "@terrazzo/parser";
import { beforeAll, describe, expect, it } from "vitest";
import { ICON_FLOOR } from "../bin/lib/contrast.mjs";
import {
  checkFileIconContrast,
  fileIconColorsOf,
} from "../bin/lib/icon-contrast.mjs";
import { FILE_KINDS } from "../src/vscode-icons/file-kinds.js";
import {
  parseIconManifest,
  type IconManifest,
} from "../src/vscode-icons/manifest.js";
import { vscodeIconThemesPlugin } from "../src/vscode-icons/plugin.js";
import {
  FILE_ICON_BACKGROUNDS,
  FILE_ICON_COLOR_TOKENS,
  ICON_THEME_FILES,
  STATUS_CODICONS,
  buildFileIconTheme,
  buildProductIconTheme,
  fileIconColors,
  type FileIconTheme,
} from "../src/vscode-icons/themes.js";
import { paletteFromTokens } from "../src/vscode/palette.js";
import { buildVscodeTheme } from "../src/vscode/theme.js";

// Reads the vendored m3l-design copy (design/) read-only; nothing is written
// outside per-test temp dirs.

const repoRoot = new URL("../", import.meta.url);
const manifestFile = new URL("design/source/icons/icons.json", repoRoot);
const resolverFile = new URL("design/source/dtcg/m3l.resolver.json", repoRoot);

const COLORS = {
  light: { glyph: "#554d50", root: "#692746" },
  dark: { glyph: "#cdc5c8", root: "#d1789e" },
} as const;

/** A small manifest with every glyph the themes need. */
function smallManifest(): IconManifest {
  const names: [string, string][] = [
    ["info", "status"],
    ["success", "status"],
    ["warning", "status"],
    ["danger", "status"],
    ["file", "files"],
    ["folder", "files"],
    ["folder-open", "files"],
    ["folder-root", "files"],
    ["folder-root-open", "files"],
    ...Object.keys(FILE_KINDS).map((kind): [string, string] => [kind, "kinds"]),
    ["files", "workbench"],
    ["settings-gear", "workbench"],
  ];
  return {
    font: { family: "m3l-icons", file: "m3l-icons.woff" },
    icons: names.map(([name, group], i) => ({
      name,
      group,
      codepoint: (0xe000 + i).toString(16).toUpperCase(),
    })),
  };
}

describe("parseIconManifest", () => {
  const valid = {
    font: { family: "m3l-icons", file: "m3l-icons.woff" },
    icons: [{ name: "file", group: "files", codepoint: "e004", title: "x" }],
  };

  it("keeps the font and the glyphs, with code points uppercased", () => {
    expect(parseIconManifest(valid)).toEqual({
      font: { family: "m3l-icons", file: "m3l-icons.woff" },
      icons: [{ name: "file", group: "files", codepoint: "E004" }],
    });
  });

  it.each([
    ["no font", { icons: valid.icons }, /font\.family/],
    [
      "a font file in a folder",
      { ...valid, font: { family: "a", file: "x/m.woff" } },
      /font\.file/,
    ],
    [
      "a font that is not WOFF",
      { ...valid, font: { family: "a", file: "m.ttf" } },
      /font\.file/,
    ],
    ["no icons", { font: valid.font }, /icons is not a non-empty array/],
    ["empty icons", { font: valid.font, icons: [] }, /non-empty array/],
    [
      "a bad code point",
      {
        font: valid.font,
        icons: [{ name: "a", group: "b", codepoint: "xyz" }],
      },
      /icons\[0\]\.codepoint/,
    ],
    [
      "a missing name",
      { font: valid.font, icons: [{ group: "b", codepoint: "E000" }] },
      /icons\[0\]\.name is not valid \(got undefined\)/,
    ],
    [
      "a repeated name",
      {
        font: valid.font,
        icons: [
          { name: "a", group: "b", codepoint: "E000" },
          { name: "a", group: "b", codepoint: "E001" },
        ],
      },
      /name a is listed twice/,
    ],
    [
      "a repeated code point",
      {
        font: valid.font,
        icons: [
          { name: "a", group: "b", codepoint: "e000" },
          { name: "c", group: "b", codepoint: "E000" },
        ],
      },
      /code point E000 is listed twice/,
    ],
  ])("rejects %s", (_label, json, message) => {
    expect(() => parseIconManifest(json)).toThrow(message);
  });

  it("describes a rejected value without echoing it whole", () => {
    expect(() => parseIconManifest(null)).toThrow(/got undefined/);
    expect(() =>
      parseIconManifest({ font: { family: null, file: "m.woff" }, icons: [] }),
    ).toThrow(/got null/);
    expect(() =>
      parseIconManifest({ font: { family: [], file: "m.woff" }, icons: [] }),
    ).toThrow(/got an array/);
  });
});

describe("FILE_KINDS", () => {
  it("uses only lowercase keys, each under one kind", () => {
    const seen = new Map<string, string>();
    for (const [kind, match] of Object.entries(FILE_KINDS)) {
      for (const [field, keys] of Object.entries(match)) {
        for (const key of keys as string[]) {
          expect(key).toBe(key.toLowerCase());
          const id = `${field}:${key}`;
          expect(
            seen.get(id),
            `${id} is under ${seen.get(id)} and ${kind}`,
          ).toBeUndefined();
          seen.set(id, kind);
        }
      }
    }
  });

  it("names every kind glyph in the vendored manifest, and nothing else", async () => {
    const manifest = parseIconManifest(
      JSON.parse(await readFile(manifestFile, "utf8")),
    );
    const kinds = manifest.icons
      .filter((glyph) => glyph.group === "kinds")
      .map((glyph) => glyph.name);
    expect(Object.keys(FILE_KINDS).sort()).toEqual(kinds.sort());
  });

  it("maps tests by their two-part extension and lock files by name", () => {
    expect(FILE_KINDS["file-test"]?.fileExtensions).toContain("test.ts");
    expect(FILE_KINDS["file-lock"]?.fileNames).toContain("pnpm-lock.yaml");
    expect(FILE_KINDS["file-code"]?.languageIds).toContain("typescript");
  });
});

describe("fileIconColors", () => {
  const palette = {
    "color.text.secondary": "#554d50",
    "color.accent.text": "#692746",
  };

  it("reads the glyph and root colours from their tokens", () => {
    expect(FILE_ICON_COLOR_TOKENS).toEqual({
      glyph: "color.text.secondary",
      root: "color.accent.text",
    });
    expect(fileIconColors(palette, "light")).toEqual(COLORS.light);
  });

  it("refuses a missing or translucent colour, naming the token", () => {
    expect(() =>
      fileIconColors({ "color.accent.text": "#692746" }, "dark"),
    ).toThrow(
      /dark: file icon colour color\.text\.secondary .*\(got nothing\)/,
    );
    expect(() =>
      fileIconColors({ ...palette, "color.accent.text": "#69274680" }, "light"),
    ).toThrow(/color\.accent\.text must be an opaque #rrggbb token/);
  });
});

describe("buildFileIconTheme", () => {
  const manifest = smallManifest();
  const theme = buildFileIconTheme(manifest, COLORS);
  const codepoint = (name: string) =>
    manifest.icons.find((glyph) => glyph.name === name)?.codepoint;

  it("loads the font from next to the theme at 150%", () => {
    expect(theme.fonts).toEqual([
      {
        id: "m3l-icons",
        src: [{ path: "./m3l-icons.woff", format: "woff" }],
        weight: "normal",
        style: "normal",
        size: "150%",
      },
    ]);
  });

  it("fills the five slots, dark in the base and light in the light section", () => {
    expect(theme.file).toBe("_file");
    expect(theme.folder).toBe("_folder");
    expect(theme.folderExpanded).toBe("_folder-open");
    expect(theme.rootFolder).toBe("_folder-root");
    expect(theme.rootFolderExpanded).toBe("_folder-root-open");
    expect(theme.light.file).toBe("_file_light");
    expect(theme.light.rootFolderExpanded).toBe("_folder-root-open_light");
  });

  it("colours every glyph text-secondary and the root folder accent", () => {
    expect(theme.iconDefinitions["_file"]).toEqual({
      fontCharacter: `\\${codepoint("file")}`,
      fontColor: COLORS.dark.glyph,
    });
    expect(theme.iconDefinitions["_file-code_light"]?.fontColor).toBe(
      COLORS.light.glyph,
    );
    expect(theme.iconDefinitions["_folder-root"]?.fontColor).toBe(
      COLORS.dark.root,
    );
    expect(theme.iconDefinitions["_folder-root-open_light"]?.fontColor).toBe(
      COLORS.light.root,
    );
  });

  it("maps every table entry in both sections", () => {
    for (const [kind, match] of Object.entries(FILE_KINDS)) {
      for (const key of match.languageIds) {
        expect(theme.languageIds[key]).toBe(`_${kind}`);
        expect(theme.light.languageIds[key]).toBe(`_${kind}_light`);
      }
      for (const key of match.fileExtensions) {
        expect(theme.fileExtensions[key]).toBe(`_${kind}`);
      }
      for (const key of match.fileNames) {
        expect(theme.light.fileNames[key]).toBe(`_${kind}_light`);
      }
    }
  });

  it("defines a kind glyph the table does not name, without associating it", () => {
    const extra: IconManifest = {
      ...manifest,
      icons: [
        ...manifest.icons,
        { name: "file-new", group: "kinds", codepoint: "E100" },
      ],
    };
    const built = buildFileIconTheme(extra, COLORS);
    expect(built.iconDefinitions["_file-new"]).toBeDefined();
    expect(Object.values(built.fileExtensions)).not.toContain("_file-new");
  });

  it("only colours glyphs with opaque #rrggbb, as VS Code requires", () => {
    for (const definition of Object.values(theme.iconDefinitions)) {
      expect(definition.fontColor).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("throws when a slot glyph or a table kind is missing", () => {
    const without = (name: string): IconManifest => ({
      ...manifest,
      icons: manifest.icons.filter((glyph) => glyph.name !== name),
    });
    expect(() => buildFileIconTheme(without("folder-open"), COLORS)).toThrow(
      /no glyph folder-open in the files group/,
    );
    expect(() => buildFileIconTheme(without("file-lock"), COLORS)).toThrow(
      /no glyph file-lock in the kinds group/,
    );
  });
});

describe("buildProductIconTheme", () => {
  const manifest = smallManifest();
  const theme = buildProductIconTheme(manifest);

  it("loads the font without a size", () => {
    expect(theme.fonts).toEqual([
      {
        id: "m3l-icons",
        src: [{ path: "./m3l-icons.woff", format: "woff" }],
        weight: "normal",
        style: "normal",
      },
    ]);
  });

  it("maps workbench glyphs by name and status glyphs to their codicons", () => {
    expect(STATUS_CODICONS).toEqual({
      info: "info",
      success: "pass",
      warning: "warning",
      danger: "error",
    });
    expect(Object.keys(theme.iconDefinitions)).toEqual([
      "info",
      "pass",
      "warning",
      "error",
      "files",
      "settings-gear",
    ]);
    expect(theme.iconDefinitions["error"]).toEqual({ fontCharacter: "\\E003" });
  });

  it("leaves out a status glyph with no codicon and every file glyph", () => {
    const extra: IconManifest = {
      ...manifest,
      icons: [
        ...manifest.icons,
        { name: "neutral", group: "status", codepoint: "E100" },
      ],
    };
    const ids = Object.keys(buildProductIconTheme(extra).iconDefinitions);
    expect(ids).not.toContain("neutral");
    expect(ids).not.toContain("file");
  });

  it("throws when a status glyph is missing or two glyphs claim one ID", () => {
    expect(() =>
      buildProductIconTheme({
        ...manifest,
        icons: manifest.icons.filter((glyph) => glyph.name !== "danger"),
      }),
    ).toThrow(/no glyph danger in the status group/);
    expect(() =>
      buildProductIconTheme({
        ...manifest,
        icons: [
          ...manifest.icons,
          { name: "pass", group: "workbench", codepoint: "E100" },
        ],
      }),
    ).toThrow(/two glyphs claim the codicon ID pass/);
  });
});

describe("the icon themes built from the vendored design/", () => {
  const built = new Map<string, string | Buffer>();
  let resolver: Resolver;

  beforeAll(async () => {
    const config = defineConfig(
      { tokens: [resolverFile.href] },
      { cwd: repoRoot },
    );
    ({ resolver } = await parse(
      [{ filename: resolverFile, src: await readFile(resolverFile, "utf8") }],
      { config },
    ));
    const plugin = vscodeIconThemesPlugin({ manifest: manifestFile });
    expect(plugin.name).toBe("m3l-vscode-icon-themes");
    await plugin.build?.({
      resolver,
      outputFile: (filename: string, contents: string | Buffer) => {
        built.set(filename, contents);
      },
    } as unknown as BuildHookOptions);
  });

  const json = (file: string): unknown =>
    JSON.parse(String(built.get(`vscode-icons/${file}`)));

  it("writes both themes and the font byte for byte", async () => {
    expect([...built.keys()]).toEqual([
      `vscode-icons/${ICON_THEME_FILES.file}`,
      `vscode-icons/${ICON_THEME_FILES.product}`,
      "vscode-icons/m3l-icons.woff",
    ]);
    const font = await readFile(
      new URL("design/source/icons/m3l-icons.woff", repoRoot),
    );
    expect(
      Buffer.compare(built.get("vscode-icons/m3l-icons.woff") as Buffer, font),
    ).toBe(0);
  });

  it("covers the 20 workbench and 4 status glyphs in the product theme", () => {
    const theme = json(ICON_THEME_FILES.product) as {
      iconDefinitions: Record<string, unknown>;
    };
    expect(Object.keys(theme.iconDefinitions)).toHaveLength(24);
  });

  it("takes the plugin's path as a string too", async () => {
    const files: string[] = [];
    await vscodeIconThemesPlugin({
      manifest: fileURLToPath(manifestFile),
    }).build?.({
      resolver,
      outputFile: (filename: string) => files.push(filename),
    } as unknown as BuildHookOptions);
    expect(files).toHaveLength(3);
  });

  it("names the manifest when it is not JSON", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-icons-manifest-"));
    try {
      const file = path.join(dir, "icons.json");
      await writeFile(file, "{ not json");
      expect(() =>
        vscodeIconThemesPlugin({ manifest: file }).build?.({
          resolver,
          outputFile: () => undefined,
        } as unknown as BuildHookOptions),
      ).toThrow(`${file} is not valid JSON`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it(`reaches ${ICON_FLOOR}:1 for every icon on every background`, () => {
    const workbench = {
      light: buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: "light" })),
        "light",
      ).colors,
      dark: buildVscodeTheme(
        paletteFromTokens(resolver.apply({ theme: "dark" })),
        "dark",
      ).colors,
    };
    const results = checkFileIconContrast(
      json(ICON_THEME_FILES.file),
      workbench,
      FILE_ICON_BACKGROUNDS,
    );
    // 14 glyphs per theme: 5 slots and 9 kinds.
    expect(results).toHaveLength(14 * FILE_ICON_BACKGROUNDS.length * 2);
    expect(results.filter((r) => !r.pass)).toEqual([]);
  });
});

describe("fileIconColorsOf and checkFileIconContrast", () => {
  const theme = buildFileIconTheme(smallManifest(), COLORS);
  const workbench = {
    light: {
      "sideBar.background": "#ffffff",
      "list.hoverBackground": "#00000010",
    },
    dark: {
      "sideBar.background": "#000000",
      "list.hoverBackground": "#ffffff10",
    },
  };

  it("collects the colours each section uses", () => {
    const dark = fileIconColorsOf(theme, "dark");
    expect(dark["_file"]).toBe(COLORS.dark.glyph);
    expect(Object.keys(dark).every((id) => !id.endsWith("_light"))).toBe(true);
    expect(fileIconColorsOf(theme, "light")["_folder-root_light"]).toBe(
      COLORS.light.root,
    );
  });

  it("checks each colour on each stack at the icon floor", () => {
    const results = checkFileIconContrast(theme, workbench, [
      ["sideBar.background"],
      ["sideBar.background", "list.hoverBackground"],
    ]);
    expect(results).toHaveLength(14 * 2 * 2);
    expect(results.every((r) => r.pass)).toBe(true);
    expect(results[0]?.fg).toMatch(/^icon:_/);
  });

  it("fails a colour under 3:1 that would pass no text floor either", () => {
    const faint: FileIconTheme = {
      ...theme,
      iconDefinitions: {
        ...theme.iconDefinitions,
        _file: { fontCharacter: "\\E004", fontColor: "#333333" },
      },
    };
    const failing = checkFileIconContrast(faint, workbench, [
      ["sideBar.background"],
    ]).filter((r) => !r.pass);
    expect(failing.map((r) => `${r.theme} ${r.fg}`)).toEqual([
      "dark icon:_file",
    ]);
  });

  it("throws when a section, a definition or its colour is missing", () => {
    expect(() =>
      fileIconColorsOf({ ...theme, light: undefined }, "light"),
    ).toThrow(/no light associations/);
    expect(() =>
      fileIconColorsOf({ iconDefinitions: {}, light: {} }, "light"),
    ).toThrow(/uses no icons/);
    expect(() =>
      fileIconColorsOf({ ...theme, iconDefinitions: {} }, "dark"),
    ).toThrow(/icon definition _file is missing or has no fontColor/);
  });
});

describe("bin/check-icon-contrast.mjs", () => {
  const script = fileURLToPath(
    new URL("bin/check-icon-contrast.mjs", repoRoot),
  );
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

  async function withDist(
    iconTheme: unknown,
    backgrounds: string,
    body: (dir: string) => void,
  ): Promise<void> {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-icons-dist-"));
    try {
      for (const sub of [
        "themes/vscode",
        "themes/vscode-icons",
        "vscode-icons",
      ]) {
        await mkdir(path.join(dir, sub), { recursive: true });
      }
      for (const [variant, bg] of [
        ["light", "#ffffff"],
        ["dark", "#000000"],
      ] as const) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({ colors: { "sideBar.background": bg } }),
        );
      }
      if (iconTheme !== undefined) {
        await writeFile(
          path.join(dir, "themes", "vscode-icons", ICON_THEME_FILES.file),
          JSON.stringify(iconTheme),
        );
      }
      await writeFile(path.join(dir, "vscode-icons", "themes.js"), backgrounds);
      body(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  const sideBar =
    'export const FILE_ICON_BACKGROUNDS = [["sideBar.background"]];\n';
  const theme = buildFileIconTheme(smallManifest(), COLORS);

  it("passes and reports the tightest pair per theme", async () => {
    await withDist(theme, sideBar, (dir) => {
      const result = run("--dist", dir);
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/ok file-icons: all 28 pairs reach 3:1/);
    });
  });

  it("exits 1 and names the failing icon", async () => {
    const faint = {
      ...theme,
      iconDefinitions: {
        ...theme.iconDefinitions,
        _file_light: { fontCharacter: "\\E004", fontColor: "#eeeeee" },
      },
    };
    await withDist(faint, sideBar, (dir) => {
      const result = run("--dist", dir);
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/file-icons: 1 of 28 pairs are below 3:1/);
      expect(result.stderr).toMatch(
        /light icon:_file_light on sideBar\.background/,
      );
    });
  });

  it("exits 2 and says to build first when the theme is missing", async () => {
    await withDist(undefined, sideBar, (dir) => {
      const result = run("--dist", dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
    });
  });

  it("exits 2 when there are no backgrounds or a key is missing", async () => {
    await withDist(
      theme,
      "export const FILE_ICON_BACKGROUNDS = [];\n",
      (dir) => {
        const result = run("--dist", dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(/exports no FILE_ICON_BACKGROUNDS/);
      },
    );
    await withDist(
      theme,
      'export const FILE_ICON_BACKGROUNDS = [["tab.activeBackground"]];\n',
      (dir) => {
        const result = run("--dist", dir);
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(
          /tab\.activeBackground is not in the theme/,
        );
      },
    );
  });

  it("exits 2 on an unknown option", () => {
    const result = run("--nope");
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/usage: check-icon-contrast\.mjs/);
  });
});
