import { describe, expect, expectTypeOf, it } from "vitest";
import type { Palette } from "../src/vscode/palette.js";
import {
  THEME_VARIANTS,
  type ThemeVariant,
  type TokenColor,
  type VscodeColorTheme,
  WORKBENCH_COLORS,
  buildVscodeTheme,
  themeFileName,
  themeName,
} from "../src/vscode/theme.js";

/** The skeleton mapping, pinned by hand from the M3L-215 contract. */
const EXPECTED_WORKBENCH_COLORS: readonly (readonly [string, string])[] = [
  ["foreground", "color.text.primary"],
  ["focusBorder", "color.focus.ring"],
  ["editor.background", "color.surface.default"],
  ["editor.foreground", "color.text.primary"],
  ["sideBar.background", "color.surface.subtle"],
  ["panel.background", "color.surface.subtle"],
  ["activityBar.background", "color.surface.sunken"],
  ["statusBar.background", "color.surface.sunken"],
  ["titleBar.activeBackground", "color.surface.sunken"],
];

/** One distinct colour per mapped token, plus tokens no key maps to. */
const PALETTE: Palette = {
  "color.text.primary": "#111111",
  "color.focus.ring": "#222222",
  "color.surface.default": "#333333",
  "color.surface.subtle": "#444444",
  "color.surface.sunken": "#555555",
  "color.overlay.scrim": "#000000a3",
  "color.text.secondary": "#666666",
};

describe("THEME_VARIANTS", () => {
  it("lists light then dark", () => {
    expect(THEME_VARIANTS).toEqual(["light", "dark"]);
  });

  it("types ThemeVariant as the union of the variants", () => {
    expectTypeOf<ThemeVariant>().toEqualTypeOf<"light" | "dark">();
    expectTypeOf(THEME_VARIANTS).toEqualTypeOf<readonly ["light", "dark"]>();
  });
});

describe("WORKBENCH_COLORS", () => {
  it("is exactly the skeleton mapping, in order", () => {
    expect(Object.entries(WORKBENCH_COLORS)).toEqual(EXPECTED_WORKBENCH_COLORS);
  });
});

describe("themeName and themeFileName", () => {
  it.each([
    ["light", "M3L Light", "m3l-light.json"],
    ["dark", "M3L Dark", "m3l-dark.json"],
  ] as const)("names the %s variant %j in %j", (variant, name, fileName) => {
    expect(themeName(variant)).toBe(name);
    expect(themeFileName(variant)).toBe(fileName);
  });
});

describe("buildVscodeTheme", () => {
  it.each(["light", "dark"] as const)(
    "builds the %s theme document from the palette",
    (variant) => {
      const theme = buildVscodeTheme(PALETTE, variant);

      expect(theme).toEqual({
        $schema: "vscode://schemas/color-theme",
        name: variant === "light" ? "M3L Light" : "M3L Dark",
        type: variant,
        colors: {
          foreground: "#111111",
          focusBorder: "#222222",
          "editor.background": "#333333",
          "editor.foreground": "#111111",
          "sideBar.background": "#444444",
          "panel.background": "#444444",
          "activityBar.background": "#555555",
          "statusBar.background": "#555555",
          "titleBar.activeBackground": "#555555",
        },
        tokenColors: [],
      });
    },
  );

  it("emits the colour keys in WORKBENCH_COLORS order", () => {
    const theme = buildVscodeTheme(PALETTE, "dark");

    expect(Object.keys(theme.colors)).toEqual(
      EXPECTED_WORKBENCH_COLORS.map(([key]) => key),
    );
  });

  it("carries a palette alpha colour through unchanged", () => {
    const theme = buildVscodeTheme(
      { ...PALETTE, "color.surface.default": "#120e10cc" },
      "dark",
    );

    expect(theme.colors["editor.background"]).toBe("#120e10cc");
  });

  it("throws an Error naming the VS Code key and the token when a token is missing", () => {
    const { "color.focus.ring": _dropped, ...palette } = PALETTE;

    expect(() => buildVscodeTheme(palette, "light")).toThrow(Error);
    expect(() => buildVscodeTheme(palette, "light")).toThrow(
      /focusBorder[\s\S]*color\.focus\.ring|color\.focus\.ring[\s\S]*focusBorder/,
    );
  });

  it("is typed as a VS Code colour theme", () => {
    expectTypeOf(buildVscodeTheme).returns.toEqualTypeOf<VscodeColorTheme>();
    expectTypeOf<
      VscodeColorTheme["$schema"]
    >().toEqualTypeOf<"vscode://schemas/color-theme">();
    expectTypeOf<VscodeColorTheme["type"]>().toEqualTypeOf<ThemeVariant>();
    expectTypeOf<VscodeColorTheme["tokenColors"]>().toEqualTypeOf<
      TokenColor[]
    >();
    expectTypeOf<TokenColor["scope"]>().toEqualTypeOf<string | string[]>();
  });
});
