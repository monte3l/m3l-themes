import { describe, expect, it } from "vitest";
import type { Palette } from "../src/vscode/palette.js";
import { resolveWorkbenchColor } from "../src/vscode/color.js";

const PALETTE: Palette = {
  "blue.700": "#065da0",
  "green.700": "#086d31",
  "blue.300": "#8ac3fe",
  "blue.100": "#d7eaff",
  "green.300": "#89d298",
  "green.100": "#d1f2d7",
  "wine.700": "#692746",
  scrim: "#120e107a",
  "text.dark": "#111111",
  "text.light": "#eeeeee",
  "ghost.red": "#ff000080",
};

describe("resolveWorkbenchColor", () => {
  it("resolves a bare string to the palette value of that token", () => {
    expect(resolveWorkbenchColor("k", "wine.700", PALETTE, "light")).toBe(
      "#692746",
    );
  });

  it("resolves a { token } entry like the bare string", () => {
    expect(
      resolveWorkbenchColor("k", { token: "wine.700" }, PALETTE, "dark"),
    ).toBe("#692746");
  });

  it("keeps a token's own alpha when the entry has none", () => {
    expect(resolveWorkbenchColor("k", "scrim", PALETTE, "light")).toBe(
      "#120e107a",
    );
  });

  it.each([
    ["light", "#111111"],
    ["dark", "#eeeeee"],
  ] as const)(
    "picks the %s side of a per-theme source",
    (variant, expected) => {
      const entry = { token: { light: "text.dark", dark: "text.light" } };
      expect(resolveWorkbenchColor("k", entry, PALETTE, variant)).toBe(
        expected,
      );
    },
  );

  it("takes the OKLab midpoint of two tokens (decision 0004 cyan, light)", () => {
    expect(
      resolveWorkbenchColor(
        "k",
        { token: { mix: ["blue.700", "green.700"] } },
        PALETTE,
        "light",
      ),
    ).toBe("#00686e");
  });

  it("does not round a nested mix to bytes (decision 0004 bright cyan, dark)", () => {
    expect(
      resolveWorkbenchColor(
        "k",
        {
          token: {
            mix: [
              { mix: ["blue.300", "blue.100"] },
              { mix: ["green.300", "green.100"] },
            ],
          },
        },
        PALETTE,
        "dark",
      ),
    ).toBe("#afdddc");
  });

  it("resolves a mix operand per variant", () => {
    const entry = {
      token: {
        mix: [
          { light: "blue.700", dark: "blue.300" },
          { light: "green.700", dark: "green.300" },
        ],
      },
    } as const;
    expect(resolveWorkbenchColor("k", entry, PALETTE, "light")).toBe("#00686e");
    expect(resolveWorkbenchColor("k", entry, PALETTE, "dark")).toBe("#88cccd");
  });

  it("multiplies the entry alpha into an opaque token", () => {
    expect(
      resolveWorkbenchColor(
        "k",
        { token: "wine.700", alpha: 0.28 },
        PALETTE,
        "light",
      ),
    ).toBe("#69274647");
  });

  it("multiplies the entry alpha into the token alpha", () => {
    // 0x7a / 255 * 0.5 = 0.2392..., which rounds to 61 = 0x3d.
    expect(
      resolveWorkbenchColor(
        "k",
        { token: "scrim", alpha: 0.5 },
        PALETTE,
        "light",
      ),
    ).toBe("#120e103d");
  });

  it("writes alpha 0 as 00 and alpha 1 as plain #rrggbb", () => {
    expect(
      resolveWorkbenchColor(
        "k",
        { token: "wine.700", alpha: 0 },
        PALETTE,
        "light",
      ),
    ).toBe("#69274600");
    expect(
      resolveWorkbenchColor(
        "k",
        { token: "wine.700", alpha: 1 },
        PALETTE,
        "light",
      ),
    ).toBe("#692746");
  });

  it.each([Number.NaN, -0.1, 1.5, Number.POSITIVE_INFINITY])(
    "throws a TypeError naming the key for alpha %s",
    (alpha) => {
      const call = () =>
        resolveWorkbenchColor(
          "editor.badAlpha",
          { token: "wine.700", alpha },
          PALETTE,
          "light",
        );
      expect(call).toThrow(TypeError);
      expect(call).toThrow(/editor\.badAlpha/);
    },
  );

  it.each([
    ["light", "#6927461c"],
    ["dark", "#69274638"],
  ] as const)("takes the %s value of a per-variant alpha", (variant, hex) => {
    expect(
      resolveWorkbenchColor(
        "editor.selectionBackground",
        { token: "wine.700", alpha: { light: 0.11, dark: 0.22 } },
        PALETTE,
        variant,
      ),
    ).toBe(hex);
  });

  it("throws a TypeError naming the key for an out-of-range per-variant alpha", () => {
    const call = () =>
      resolveWorkbenchColor(
        "editor.badAlpha",
        { token: "wine.700", alpha: { light: 0.1, dark: 1.5 } },
        PALETTE,
        "dark",
      );
    expect(call).toThrow(TypeError);
    expect(call).toThrow(/editor\.badAlpha/);
  });

  it("throws an Error naming the key and the token when the token is missing", () => {
    const call = () =>
      resolveWorkbenchColor("focusBorder", "no.such.token", PALETTE, "light");
    expect(call).toThrow(Error);
    expect(call).toThrow(/focusBorder/);
    expect(call).toThrow(/no\.such\.token/);
  });

  it("does not find a token on the prototype chain", () => {
    expect(() =>
      resolveWorkbenchColor("k", "toString", PALETTE, "light"),
    ).toThrow(/toString/);
  });

  it("throws when a mix operand is translucent", () => {
    expect(() =>
      resolveWorkbenchColor(
        "k",
        { token: { mix: ["ghost.red", "blue.700"] } },
        PALETTE,
        "light",
      ),
    ).toThrow(/k/);
  });

  it("names the key and the operand token id when a mix operand is translucent", () => {
    expect(() =>
      resolveWorkbenchColor(
        "terminal.ansiX",
        { token: { mix: ["ghost.red", "blue.700"] } },
        PALETTE,
        "light",
      ),
    ).toThrow(/terminal\.ansiX.*ghost\.red.*translucent/);
  });

  it("gives six digits when the combined alpha rounds to byte 255", () => {
    expect(
      resolveWorkbenchColor(
        "k",
        { token: "wine.700", alpha: 0.999 },
        PALETTE,
        "light",
      ),
    ).toBe("#692746");
  });

  it.each(["red", "#fff", "#12345", "#1234567", "#gggggg"])(
    "throws a TypeError naming the key and token for malformed value %j",
    (value) => {
      const palette: Palette = { "wine.700": value };

      expect(() =>
        resolveWorkbenchColor("focusBorder", "wine.700", palette, "light"),
      ).toThrow(TypeError);
      expect(() =>
        resolveWorkbenchColor("focusBorder", "wine.700", palette, "light"),
      ).toThrow(/focusBorder.*wine\.700.*not #rrggbb or #rrggbbaa/);
    },
  );
});
