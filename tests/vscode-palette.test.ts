import type { TokenNormalized, TokenNormalizedSet } from "@terrazzo/parser";
import { describe, expect, expectTypeOf, it } from "vitest";
import { type Palette, paletteFromTokens } from "../src/vscode/palette.js";

/**
 * A minimal normalized token: only the fields paletteFromTokens reads. The
 * real TokenNormalized carries source locations, alias chains and more that
 * the palette never looks at.
 */
function token(id: string, $type: string, $value: unknown): TokenNormalized {
  return { id, $type, $value } as unknown as TokenNormalized;
}

function color(id: string, $value: Record<string, unknown>): TokenNormalized {
  return token(id, "color", {
    colorSpace: "srgb",
    components: [0, 0, 0],
    ...$value,
  });
}

function setOf(...tokens: TokenNormalized[]): TokenNormalizedSet {
  return Object.fromEntries(tokens.map((t) => [t.id, t]));
}

describe("paletteFromTokens", () => {
  it("maps each colour token id to its hex value", () => {
    const palette = paletteFromTokens(
      setOf(
        color("color.surface.default", { hex: "#fefcfd", alpha: 1 }),
        color("color.text.primary", { hex: "#1a1617", alpha: 1 }),
      ),
    );

    expect(palette).toEqual({
      "color.surface.default": "#fefcfd",
      "color.text.primary": "#1a1617",
    });
  });

  it("lowercases the hex value", () => {
    const palette = paletteFromTokens(
      setOf(color("color.focus.ring", { hex: "#E799B9", alpha: 1 })),
    );

    expect(palette).toEqual({ "color.focus.ring": "#e799b9" });
  });

  it("leaves out every token that is not a colour", () => {
    const palette = paletteFromTokens(
      setOf(
        color("color.surface.default", { hex: "#120e10", alpha: 1 }),
        token("space.md", "dimension", { value: 16, unit: "px" }),
        token("font.weight.bold", "fontWeight", 700),
        token("duration.fast", "duration", { value: 120, unit: "ms" }),
        token("shadow.raised", "shadow", [
          {
            color: {
              colorSpace: "srgb",
              components: [0, 0, 0],
              alpha: 1,
              hex: "#000000",
            },
          },
        ]),
      ),
    );

    expect(palette).toEqual({ "color.surface.default": "#120e10" });
  });

  it("returns an empty palette for a set with no colour tokens", () => {
    expect(paletteFromTokens(setOf(token("opacity", "number", 0.5)))).toEqual(
      {},
    );
  });

  describe("alpha", () => {
    it.each([
      [0.64, "#000000a3"],
      [0.48, "#1201107a"],
      [0.5, "#12011080"],
      [0, "#12011000"],
    ])("appends alpha %d as two hex digits (%s)", (alpha, expected) => {
      const hex = expected.slice(0, 7);
      const palette = paletteFromTokens(
        setOf(color("color.overlay.scrim", { hex, alpha })),
      );

      expect(palette["color.overlay.scrim"]).toBe(expected);
    });

    it("writes the alpha digits in lowercase", () => {
      // 0.7 * 255 = 178.5 -> 179 = 0xb3
      const palette = paletteFromTokens(
        setOf(color("color.overlay.scrim", { hex: "#ABCDEF", alpha: 0.7 })),
      );

      expect(palette["color.overlay.scrim"]).toBe("#abcdefb3");
    });

    it("emits plain #rrggbb when alpha is 1", () => {
      const palette = paletteFromTokens(
        setOf(color("color.text.primary", { hex: "#faf5f7", alpha: 1 })),
      );

      expect(palette["color.text.primary"]).toBe("#faf5f7");
    });

    it("emits plain #rrggbb when alpha is absent", () => {
      const palette = paletteFromTokens(
        setOf(color("color.text.primary", { hex: "#faf5f7" })),
      );

      expect(palette["color.text.primary"]).toBe("#faf5f7");
    });
  });

  describe("invalid colour tokens", () => {
    it.each([
      ["missing", undefined],
      ["three-digit", "#fff"],
      ["no hash", "fefcfd"],
      ["non-hex digits", "#fefcfg"],
      ["eight-digit", "#fefcfd80"],
      ["a number", 0xfefcfd],
    ])(
      "throws a TypeError naming the token when the hex is %s",
      (_label, hex) => {
        const tokens = setOf(
          color("color.bad.hex", hex === undefined ? {} : { hex }),
        );

        expect(() => paletteFromTokens(tokens)).toThrow(TypeError);
        expect(() => paletteFromTokens(tokens)).toThrow(/color\.bad\.hex/);
      },
    );

    it.each([
      ["above 1", 1.5],
      ["below 0", -0.1],
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["a string", "0.5"],
    ])(
      "throws a TypeError naming the token when the alpha is %s",
      (_label, alpha) => {
        const tokens = setOf(
          color("color.bad.alpha", { hex: "#000000", alpha }),
        );

        expect(() => paletteFromTokens(tokens)).toThrow(TypeError);
        expect(() => paletteFromTokens(tokens)).toThrow(/color\.bad\.alpha/);
      },
    );
  });

  it("is typed as a read-only string record", () => {
    expectTypeOf(paletteFromTokens).returns.toEqualTypeOf<Palette>();
    expectTypeOf<Palette>().toEqualTypeOf<Readonly<Record<string, string>>>();
  });
});
