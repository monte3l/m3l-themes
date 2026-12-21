import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contrastRatio, relativeLuminance } from "../bin/lib/contrast.mjs";

const RUNS = { seed: 20260101, numRuns: 300 } as const;
const EPSILON = 1e-9;

const byte = fc.integer({ min: 0, max: 255 });
const toHex = (r: number, g: number, b: number): string =>
  `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;

/** A six-digit hex colour in lower case. */
const hexColour = fc.tuple(byte, byte, byte).map(([r, g, b]) => toHex(r, g, b));
/** The same colours, with each letter independently upper or lower case. */
const mixedCaseHex = fc
  .tuple(hexColour, fc.array(fc.boolean(), { minLength: 7, maxLength: 7 }))
  .map(([hex, flips]) =>
    [...hex].map((c, i) => (flips[i] ? c.toUpperCase() : c)).join(""),
  );

const SIX_DIGIT_HEX = /^#[0-9a-f]{6}$/i;

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
}

// On fast-check 4, fc.assert returns void for a sync property; on 5 it returns a
// Promise that rejects on failure. Promise.resolve keeps the await valid on both,
// and can become a plain await after the bump.
describe("relativeLuminance properties", () => {
  it("is finite and within [0, 1] for any six-digit hex", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(mixedCaseHex, (hex) => {
          const l = relativeLuminance(hex);
          expect(Number.isFinite(l)).toBe(true);
          expect(l).toBeGreaterThanOrEqual(0);
          expect(l).toBeLessThanOrEqual(1);
        }),
        RUNS,
      ),
    );
  });

  it("is case-insensitive", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(hexColour, (hex) => {
          expect(relativeLuminance(hex.toUpperCase())).toBe(
            relativeLuminance(hex.toLowerCase()),
          );
        }),
        RUNS,
      ),
    );
  });

  it("never decreases when one channel is raised and the others stay fixed", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(
          byte,
          byte,
          byte,
          fc.constantFrom(0, 1, 2),
          byte,
          byte,
          (r, g, b, channel, x, y) => {
            const withChannel = (value: number): string => {
              const rgb: [number, number, number] = [r, g, b];
              rgb[channel] = value;
              return toHex(...rgb);
            };
            const lowHex = withChannel(Math.min(x, y));
            const highHex = withChannel(Math.max(x, y));
            expect(relativeLuminance(highHex)).toBeGreaterThanOrEqual(
              relativeLuminance(lowHex),
            );
          },
        ),
        RUNS,
      ),
    );
  });

  describe("input validation", () => {
    function expectTypeError(input: unknown): void {
      const error = thrownBy(() => relativeLuminance(input as string));
      expect(error).toBeInstanceOf(TypeError);
    }

    it("throws a TypeError for any string that is not a six-digit hex", async () => {
      await Promise.resolve(
        fc.assert(
          fc.property(
            fc.string().filter((s) => !SIX_DIGIT_HEX.test(s)),
            expectTypeError,
          ),
          RUNS,
        ),
      );
    });

    it("throws a TypeError for near-miss hex strings", async () => {
      const nearMiss = fc.oneof(
        // three-digit shorthand
        fc
          .tuple(
            fc.integer({ min: 0, max: 15 }),
            fc.integer({ min: 0, max: 15 }),
          )
          .chain(([a, b]) =>
            fc
              .integer({ min: 0, max: 15 })
              .map(
                (c) => `#${a.toString(16)}${b.toString(16)}${c.toString(16)}`,
              ),
          ),
        // eight-digit hex with alpha
        fc
          .tuple(hexColour, byte)
          .map(([hex, alpha]) => hex + alpha.toString(16).padStart(2, "0")),
        // missing '#'
        hexColour.map((hex) => hex.slice(1)),
        // a non-hex character in one of the six positions
        fc
          .tuple(
            hexColour,
            fc.integer({ min: 1, max: 6 }),
            fc.constantFrom("g", "G", "z", " ", "-", "x"),
          )
          .map(([hex, at, bad]) => hex.slice(0, at) + bad + hex.slice(at + 1)),
        // surrounding whitespace
        hexColour.map((hex) => ` ${hex}`),
        hexColour.map((hex) => `${hex}\n`),
      );
      await Promise.resolve(
        fc.assert(fc.property(nearMiss, expectTypeError), RUNS),
      );
    });

    it("throws a TypeError for any non-string value", async () => {
      await Promise.resolve(
        fc.assert(
          fc.property(
            fc.anything().filter((v) => typeof v !== "string"),
            expectTypeError,
          ),
          RUNS,
        ),
      );
    });
  });
});

describe("contrastRatio properties", () => {
  it("is finite and within [1, 21]", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(mixedCaseHex, mixedCaseHex, (a, b) => {
          const ratio = contrastRatio(a, b);
          expect(Number.isFinite(ratio)).toBe(true);
          expect(ratio).toBeGreaterThanOrEqual(1 - EPSILON);
          expect(ratio).toBeLessThanOrEqual(21 + EPSILON);
        }),
        RUNS,
      ),
    );
  });

  it("is symmetric", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(hexColour, hexColour, (a, b) => {
          expect(contrastRatio(a, b)).toBe(contrastRatio(b, a));
        }),
        RUNS,
      ),
    );
  });

  it("is exactly 1 for a colour against itself", async () => {
    await Promise.resolve(
      fc.assert(
        fc.property(hexColour, (a) => {
          expect(contrastRatio(a, a)).toBe(1);
        }),
        RUNS,
      ),
    );
  });
});
