import { describe, expect, it } from "vitest";
import {
  checkWorkbenchContrast,
  compositeOver,
} from "../bin/lib/workbench-contrast.mjs";

describe("compositeOver", () => {
  it("composites 50% black over white to #7f7f7f", () => {
    expect(compositeOver("#00000080", "#ffffff")).toBe("#7f7f7f");
  });

  it("returns an opaque foreground unchanged", () => {
    expect(compositeOver("#123456", "#ffffff")).toBe("#123456");
  });

  it("returns the background for a fully transparent foreground", () => {
    expect(compositeOver("#12345600", "#abcdef")).toBe("#abcdef");
  });
});

const themes = (colors: Record<string, string>) => ({
  light: colors,
  dark: colors,
});

describe("checkWorkbenchContrast", () => {
  it("returns one result per pair and theme, light then dark", () => {
    const results = checkWorkbenchContrast(
      themes({ fg: "#000000", bg: "#ffffff" }),
      [{ fg: "fg", bg: ["bg"] }],
    );
    expect(results.map((r) => r.theme)).toEqual(["light", "dark"]);
    expect(results[0]).toMatchObject({
      fg: "fg",
      bg: "bg",
      fgHex: "#000000",
      bgHex: "#ffffff",
      pass: true,
    });
    expect(results[0]?.ratio).toBeCloseTo(21, 5);
  });

  it("restricts a pair to its themes", () => {
    const results = checkWorkbenchContrast(
      themes({ fg: "#000000", bg: "#ffffff" }),
      [{ fg: "fg", bg: ["bg"], themes: ["dark"] }],
    );
    expect(results.map((r) => r.theme)).toEqual(["dark"]);
  });

  it("composites stacked background layers over the bottom layer", () => {
    const [result] = checkWorkbenchContrast(
      themes({ fg: "#000000", base: "#ffffff", layer: "#00000080" }),
      [{ fg: "fg", bg: ["base", "layer"], themes: ["light"] }],
    );
    expect(result?.bgHex).toBe("#7f7f7f");
  });

  it("composites a translucent foreground over the background", () => {
    const [result] = checkWorkbenchContrast(
      themes({ fg: "#00000080", bg: "#ffffff" }),
      [{ fg: "fg", bg: ["bg"], themes: ["light"] }],
    );
    expect(result?.fgHex).toBe("#7f7f7f");
  });

  it("reports a failing pair with pass false", () => {
    const [result] = checkWorkbenchContrast(
      themes({ fg: "#777777", bg: "#888888" }),
      [{ fg: "fg", bg: ["bg"], themes: ["light"] }],
    );
    expect(result?.pass).toBe(false);
    expect(result?.ratio).toBeLessThan(4.5);
  });

  it("throws when the bottom background layer is translucent", () => {
    expect(() =>
      checkWorkbenchContrast(themes({ fg: "#000000", bg: "#ffffff80" }), [
        { fg: "fg", bg: ["bg"] },
      ]),
    ).toThrow(/bg/);
  });

  it("throws naming a key that a theme lacks", () => {
    expect(() =>
      checkWorkbenchContrast(themes({ fg: "#000000", bg: "#ffffff" }), [
        { fg: "fg", bg: ["bg", "missing.key"] },
      ]),
    ).toThrow(/missing\.key/);
    expect(() =>
      checkWorkbenchContrast(themes({ bg: "#ffffff" }), [
        { fg: "absent.fg", bg: ["bg"] },
      ]),
    ).toThrow(/absent\.fg/);
  });

  it("throws on a pair with an empty background stack", () => {
    expect(() =>
      checkWorkbenchContrast(themes({ fg: "#000000", bg: "#ffffff" }), [
        { fg: "fg", bg: [] as unknown as [string] },
      ]),
    ).toThrow(/empty background stack/);
  });
});
