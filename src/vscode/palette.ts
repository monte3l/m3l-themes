/**
 * Flattens a resolved m3l token set into a palette of VS Code colour strings.
 */
import type { TokenNormalizedSet } from "@terrazzo/parser";

/** A token id mapped to its VS Code colour string, `#rrggbb` or `#rrggbbaa`. */
export type Palette = Readonly<Record<string, string>>;

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

/** Reads an own property of an unknown value, or `undefined` when absent. */
function ownField(value: unknown, field: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return Object.hasOwn(value, field)
    ? (value as Record<string, unknown>)[field]
    : undefined;
}

/** A short, safe rendering of a rejected value for an error message. */
function describeValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") return String(value);
  return typeof value;
}

/** Converts one colour token's `$value` to `#rrggbb[aa]`, or throws a TypeError naming `id`. */
function colorString(id: string, value: unknown): string {
  const hex = ownField(value, "hex");
  if (typeof hex !== "string" || !HEX_PATTERN.test(hex)) {
    throw new TypeError(
      `colour token ${id} has no #rrggbb hex value (got ${describeValue(hex)})`,
    );
  }
  const alpha = ownField(value, "alpha");
  if (alpha === undefined) return hex.toLowerCase();
  if (
    typeof alpha !== "number" ||
    !Number.isFinite(alpha) ||
    alpha < 0 ||
    alpha > 1
  ) {
    throw new TypeError(
      `colour token ${id} has an alpha that is not a number in [0, 1] (got ${describeValue(alpha)})`,
    );
  }
  if (alpha === 1) return hex.toLowerCase();
  const digits = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${digits}`.toLowerCase();
}

/**
 * Builds a {@link Palette} from a resolved token set, keeping only colour
 * tokens. A colour with an alpha below 1 gains two hex alpha digits
 * (`Math.round(alpha * 255)`); alpha 1 or absent gives plain `#rrggbb`.
 *
 * @param tokens - the set returned by `resolver.apply(...)`.
 * @returns token id to lowercase `#rrggbb` or `#rrggbbaa`.
 * @throws TypeError naming the token id when a colour token has no valid
 *   `#rrggbb` hex or an alpha outside the finite range [0, 1].
 *
 * @example
 * ```ts
 * import { paletteFromTokens } from "./palette.js";
 *
 * const palette = paletteFromTokens(resolver.apply({ theme: "dark" }));
 * palette["color.overlay.scrim"]; // "#000000a3"
 * ```
 */
export function paletteFromTokens(tokens: TokenNormalizedSet): Palette {
  const palette: Record<string, string> = {};
  for (const [id, token] of Object.entries(tokens)) {
    if (token.$type !== "color") continue;
    palette[id] = colorString(id, token.$value);
  }
  return palette;
}
