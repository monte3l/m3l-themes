import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  SURFACES,
  SYNTAX_ROLES,
  TEXT_FLOOR,
  checkSyntaxContrast,
  contrastRatio,
  loadThemes,
  relativeLuminance,
} from "../bin/lib/contrast.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const dtcgDir = path.join(repoRoot, "design", "source", "dtcg");
const script = path.join(repoRoot, "bin", "check-contrast.mjs");

describe("relativeLuminance", () => {
  // Worked examples from design/source/foundations/contrast.md.
  it.each([
    ["#692746", 0.049],
    ["#fefcfd", 0.9778],
    ["#d1789e", 0.2946],
    ["#30292c", 0.024],
  ])("matches the m3l-design value for %s", (hex, expected) => {
    expect(relativeLuminance(hex)).toBeCloseTo(expected, 4);
  });

  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBe(1);
  });

  it.each(["692746", "#69274", "#69274g", "#6927466f", ""])(
    "rejects %j, which is not a six-digit hex colour",
    (hex) => {
      expect(() => relativeLuminance(hex)).toThrow(/hex colour/);
    },
  );
});

describe("contrastRatio", () => {
  it("is 21 for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 10);
  });

  it.each([
    ["#692746", "#fefcfd", 10.39],
    ["#d1789e", "#30292c", 4.66],
    ["#6f6669", "#ece6e8", 4.51],
  ])("gives %s on %s the m3l-design ratio %d", (fg, bg, expected) => {
    expect(contrastRatio(fg, bg)).toBeCloseTo(expected, 2);
  });

  it("does not depend on which colour is the foreground", () => {
    expect(contrastRatio("#fefcfd", "#692746")).toBe(
      contrastRatio("#692746", "#fefcfd"),
    );
  });
});

describe("the syntax role table", () => {
  it("names the nine syntax roles of the mapping (tracker: M3L-6)", () => {
    expect(Object.keys(SYNTAX_ROLES)).toEqual([
      "foreground",
      "punctuation",
      "comment",
      "keyword",
      "type",
      "function",
      "string",
      "constant",
      "invalid",
    ]);
  });

  it("checks every surface text can sit on", () => {
    expect(SURFACES).toEqual([
      "color.surface.default",
      "color.surface.subtle",
      "color.surface.sunken",
      "color.surface.raised",
      "color.surface.hover",
      "color.surface.selected",
      "color.surface.code",
    ]);
  });

  it("uses the WCAG 2.2 AA text floor", () => {
    expect(TEXT_FLOOR).toBe(4.5);
  });
});

describe("checkSyntaxContrast on the vendored tokens", () => {
  it("checks every role on every surface in both themes, and all pass", async () => {
    const results = checkSyntaxContrast(await loadThemes(dtcgDir));
    expect(results).toHaveLength(9 * 7 * 2);
    expect(results.filter((r) => !r.pass)).toEqual([]);
  });

  // Hand-pinned from the mapping's own contrast table, so a re-sync that
  // moves these pairs shows up here as well as in the gate.
  it.each([
    ["light", "comment", "color.surface.sunken", "#6f6669", "#ece6e8", 4.51],
    ["dark", "keyword", "color.surface.hover", "#d1789e", "#30292c", 4.66],
  ])(
    "finds the tightest %s pair: %s on %s",
    async (theme, role, surface, fg, bg, ratio) => {
      const results = checkSyntaxContrast(await loadThemes(dtcgDir));
      const inTheme = results.filter((r) => r.theme === theme);
      const tightest = inTheme.reduce((a, b) => (b.ratio < a.ratio ? b : a));
      expect(tightest).toMatchObject({ theme, role, surface, fg, bg });
      expect(tightest.ratio).toBeCloseTo(ratio, 2);
    },
  );

  it("resolves type from the wine primitives, not a semantic token", async () => {
    const results = checkSyntaxContrast(await loadThemes(dtcgDir));
    const type = (theme: string) =>
      results.find(
        (r) =>
          r.theme === theme &&
          r.role === "type" &&
          r.surface === "color.surface.default",
      );
    expect(type("light")?.token).toBe("color.wine.600");
    expect(type("dark")?.token).toBe("color.wine.300");
  });
});

describe("checkSyntaxContrast on altered tokens", () => {
  it("fails a role that drops below 4.5:1, and only that pair", async () => {
    const themes = await loadThemes(dtcgDir);
    const hover = themes.dark.color.surface.hover.$value;
    // #5c5558 on the dark hover surface is well under 4.5:1.
    themes.dark.color.text.tertiary.$value = { ...hover, hex: "#5c5558" };
    const failures = checkSyntaxContrast(themes).filter((r) => !r.pass);
    expect(failures.length).toBeGreaterThan(0);
    for (const failure of failures) {
      expect(failure).toMatchObject({ theme: "dark", role: "comment" });
      expect(failure.ratio).toBeLessThan(TEXT_FLOOR);
    }
  });

  it("throws when a role's token is missing", async () => {
    const themes = await loadThemes(dtcgDir);
    delete (themes.light.color as Record<string, unknown>)["wine"];
    expect(() => checkSyntaxContrast(themes)).toThrow(/color\.wine\.600/);
  });

  it("throws on a translucent colour, whose ratio depends on what is under it", async () => {
    const themes = await loadThemes(dtcgDir);
    const code = themes.light.color.surface.code.$value;
    themes.light.color.surface.code.$value = { ...code, alpha: 0.5 };
    expect(() => checkSyntaxContrast(themes)).toThrow(/color\.surface\.code/);
  });
});

describe("bin/check-contrast.mjs", () => {
  function run(dir?: string) {
    const args = dir === undefined ? [script] : [script, dir];
    return spawnSync(process.execPath, args, { encoding: "utf8" });
  }

  function runArgs(...args: string[]) {
    return spawnSync(process.execPath, [script, ...args], {
      encoding: "utf8",
    });
  }

  async function withTempDir(body: (dir: string) => Promise<void>) {
    const dir = await mkdtemp(path.join(tmpdir(), "m3l-contrast-dist-"));
    try {
      await body(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  it("passes on the vendored tokens and says how many pairs it checked", () => {
    const result = run(dtcgDir);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/126 pairs/);
  });

  it("says the workbench check is skipped when given a dtcg directory", () => {
    const result = run(dtcgDir);
    expect(result.stdout).toMatch(/workbench[^\n]*skipped/i);
  });

  it("exits 1 and names the failing pair when a token drops below the floor", async () => {
    const sandbox = await mkdtemp(path.join(tmpdir(), "m3l-contrast-"));
    try {
      await cp(dtcgDir, sandbox, { recursive: true });
      const file = path.join(sandbox, "theme-light.tokens.json");
      const tree = JSON.parse(await readFile(file, "utf8")) as {
        color: { text: { tertiary: { $value: string } } };
      };
      // neutral.300 is far too light for text on the light surfaces.
      tree.color.text.tertiary.$value = "{color.neutral.300}";
      await writeFile(file, JSON.stringify(tree));
      const result = run(sandbox);
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(
        /light\s+comment\s+on color\.surface\.default/,
      );
      expect(result.stdout).toMatch(/workbench check skipped/);
    } finally {
      await rm(sandbox, { recursive: true, force: true });
    }
  });

  it("exits 2 when the tokens cannot be read", () => {
    const result = run(path.join(tmpdir(), "m3l-contrast-missing-dir"));
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/cannot check contrast/);
  });

  it("exits 2 and says to build first when --dist is an empty directory", async () => {
    await withTempDir((dir) => {
      const result = runArgs("--dist", dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/run pnpm build first/);
      return Promise.resolve();
    });
  });

  it("exits 2 when the built TEXT_PAIRS is empty", async () => {
    await withTempDir(async (dir) => {
      await mkdir(path.join(dir, "themes", "vscode"), { recursive: true });
      await mkdir(path.join(dir, "vscode"), { recursive: true });
      for (const variant of ["light", "dark"]) {
        await writeFile(
          path.join(dir, "themes", "vscode", `m3l-${variant}.json`),
          JSON.stringify({ colors: { a: "#000000" }, tokenColors: [] }),
        );
      }
      await writeFile(
        path.join(dir, "vscode", "workbench-colors.js"),
        "export const TEXT_PAIRS = [];\nexport const SYNTAX_HIGHLIGHT_PAIRS = TEXT_PAIRS;\n",
      );
      const result = runArgs("--dist", dir);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/no workbench text pairs/);
    });
  });

  it.each([[["--bogus"]], [["one", "two"]]])(
    "exits 2 with usage for arguments %j",
    (args) => {
      const result = runArgs(...args);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/usage:/);
    },
  );
});
