import type {
  BuildHookOptions,
  Plugin,
  Resolver,
  TokenNormalized,
  TokenNormalizedSet,
} from "@terrazzo/parser";
import { describe, expect, it, vi } from "vitest";
import { vscodeThemePlugin } from "../src/vscode/plugin.js";

function color(id: string, hex: string): TokenNormalized {
  return {
    id,
    $type: "color",
    $value: { colorSpace: "srgb", components: [0, 0, 0], hex, alpha: 1 },
  } as unknown as TokenNormalized;
}

/** Every token the skeleton WORKBENCH_COLORS maps, one colour per variant. */
function tokenSet(surface: string, text: string): TokenNormalizedSet {
  return Object.fromEntries(
    [
      color("color.text.primary", text),
      color("color.focus.ring", "#692746"),
      color("color.surface.default", surface),
      color("color.surface.subtle", "#faf5f7"),
      color("color.surface.sunken", "#ece6e8"),
    ].map((t) => [t.id, t]),
  );
}

const LIGHT = tokenSet("#fefcfd", "#1a1617");
const DARK = tokenSet("#120e10", "#faf5f7");

interface Written {
  filename: string;
  contents: string | Buffer;
}

/**
 * A fake build context: a resolver whose apply hands back a fixed set per
 * theme, and an outputFile that records what it is given. The plugin reads
 * only these two fields.
 */
function fakeBuild(
  apply: (input: Record<string, string>) => TokenNormalizedSet,
) {
  const written: Written[] = [];
  const applySpy = vi.fn(apply);
  const options = {
    resolver: { apply: applySpy } as unknown as Resolver,
    outputFile: (filename: string, contents: string | Buffer) => {
      written.push({ filename, contents });
    },
  } as unknown as BuildHookOptions;
  return { options, written, applySpy };
}

function byTheme(input: Record<string, string>): TokenNormalizedSet {
  if (input["theme"] === "light") return LIGHT;
  if (input["theme"] === "dark") return DARK;
  throw new Error(`unexpected input ${JSON.stringify(input)}`);
}

async function runBuild(
  plugin: Plugin,
  options: BuildHookOptions,
): Promise<void> {
  if (plugin.build === undefined) throw new Error("plugin has no build hook");
  await plugin.build(options);
}

describe("vscodeThemePlugin", () => {
  it("is named m3l-vscode-theme and has a build hook", () => {
    const plugin = vscodeThemePlugin();

    expect(plugin.name).toBe("m3l-vscode-theme");
    expect(typeof plugin.build).toBe("function");
  });

  it("applies the resolver once per variant, light then dark", async () => {
    const { options, applySpy } = fakeBuild(byTheme);

    await runBuild(vscodeThemePlugin(), options);

    expect(applySpy.mock.calls).toEqual([
      [{ theme: "light" }],
      [{ theme: "dark" }],
    ]);
  });

  it("writes vscode/m3l-light.json then vscode/m3l-dark.json", async () => {
    const { options, written } = fakeBuild(byTheme);

    await runBuild(vscodeThemePlugin(), options);

    expect(written.map((w) => w.filename)).toEqual([
      "vscode/m3l-light.json",
      "vscode/m3l-dark.json",
    ]);
  });

  it.each([
    [0, "M3L Light", "light", "#fefcfd", "#1a1617"],
    [1, "M3L Dark", "dark", "#120e10", "#faf5f7"],
  ] as const)(
    "file %i is the %s theme as two-space JSON with a trailing newline",
    async (index, name, type, background, foreground) => {
      const { options, written } = fakeBuild(byTheme);

      await runBuild(vscodeThemePlugin(), options);

      const contents = written[index]?.contents;
      expect(contents).toBeTypeOf("string");
      const text = String(contents);
      const parsed = JSON.parse(text) as Record<string, unknown>;
      expect(text).toBe(`${JSON.stringify(parsed, null, 2)}\n`);
      expect(parsed).toMatchObject({
        $schema: "vscode://schemas/color-theme",
        name,
        type,
        colors: {
          "editor.background": background,
          "editor.foreground": foreground,
          focusBorder: "#692746",
        },
        tokenColors: [],
      });
    },
  );

  it("lets a resolver error propagate and writes nothing", async () => {
    const failure = new Error("resolver failed");
    const { options, written } = fakeBuild(() => {
      throw failure;
    });

    await expect(runBuild(vscodeThemePlugin(), options)).rejects.toBe(failure);
    expect(written).toEqual([]);
  });

  it("lets a missing-token error propagate", async () => {
    const { "color.focus.ring": _dropped, ...incomplete } = LIGHT;
    const { options, written } = fakeBuild(() => incomplete);

    await expect(runBuild(vscodeThemePlugin(), options)).rejects.toThrow(
      /color\.focus\.ring/,
    );
    expect(written).toEqual([]);
  });
});
