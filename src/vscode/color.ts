/**
 * Resolves a {@link WorkbenchColor} entry to the colour string VS Code reads
 * (decision 0005), including the OKLab midpoints of the ANSI palette
 * (decision 0004).
 */
import type { Palette } from "./palette.js";
import type { ThemeVariant } from "./theme.js";
import type { TokenSource, WorkbenchColor } from "./workbench-colors.js";

/** A colour as float sRGB channels and alpha, each in `[0, 1]`. */
interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i;

/** Parses `#rrggbb` or `#rrggbbaa`; throws naming the key on anything else. */
function parseHex(key: string, tokenId: string, value: string): Rgba {
  const match = HEX_RE.exec(value);
  if (match === null) {
    throw new TypeError(
      `VS Code colour ${key} maps to token ${tokenId}, whose value ${value} is not #rrggbb or #rrggbbaa`,
    );
  }
  const [, r = "", g = "", b = "", a = "ff"] = match;
  return {
    r: Number.parseInt(r, 16) / 255,
    g: Number.parseInt(g, 16) / 255,
    b: Number.parseInt(b, 16) / 255,
    a: Number.parseInt(a, 16) / 255,
  };
}

/** sRGB transfer function, encoded to linear. */
function toLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** sRGB transfer function, linear to encoded. */
function fromLinear(c: number): number {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** Float sRGB to OKLab, with Björn Ottosson's matrices. */
function toOklab({ r, g, b }: Rgba): readonly [number, number, number] {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab to float sRGB (unclamped), with Björn Ottosson's matrices. */
function fromOklab([L, A, B]: readonly [number, number, number]): Rgba {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    a: 1,
  };
}

/** The OKLab midpoint of two opaque colours, as float sRGB. */
function mixOklab(x: Rgba, y: Rgba): Rgba {
  const [L1, A1, B1] = toOklab(x);
  const [L2, A2, B2] = toOklab(y);
  return fromOklab([(L1 + L2) / 2, (A1 + A2) / 2, (B1 + B2) / 2]);
}

/** A source as `variant` reads it, for an error message: its token id(s). */
function describeSource(source: TokenSource, variant: ThemeVariant): string {
  if (typeof source === "string") return `token ${source}`;
  if ("mix" in source) {
    const [x, y] = source.mix;
    return `a mix of ${describeSource(x, variant)} and ${describeSource(y, variant)}`;
  }
  return describeSource(source[variant], variant);
}

/**
 * Resolves `source` for `variant` to float sRGB. A mix result is kept as
 * floats, so a nested mix is not rounded before the outer one.
 */
function resolveSource(
  key: string,
  source: TokenSource,
  palette: Palette,
  variant: ThemeVariant,
): Rgba {
  if (typeof source === "string") {
    const value = Object.hasOwn(palette, source) ? palette[source] : undefined;
    if (value === undefined) {
      throw new Error(
        `VS Code colour ${key} maps to token ${source}, which is not in the palette`,
      );
    }
    return parseHex(key, source, value);
  }
  if ("mix" in source) {
    const opaque = (operand: TokenSource): Rgba => {
      const rgba = resolveSource(key, operand, palette, variant);
      if (Math.round(rgba.a * 255) !== 255) {
        throw new Error(
          `VS Code colour ${key} mixes ${describeSource(operand, variant)}, which is translucent; mix operands must be opaque`,
        );
      }
      return rgba;
    };
    const [x, y] = source.mix;
    return mixOklab(opaque(x), opaque(y));
  }
  return resolveSource(key, source[variant], palette, variant);
}

/** A float in `[0, 1]` as two lowercase hex digits, clamped and rounded. */
function byteHex(c: number): string {
  return Math.round(Math.min(1, Math.max(0, c)) * 255)
    .toString(16)
    .padStart(2, "0");
}

/**
 * Resolves one {@link WORKBENCH_COLORS} entry to the colour VS Code reads.
 *
 * A token id reads the palette; `{ light, dark }` picks the source for
 * `variant`; `{ mix: [a, b] }` is the OKLab midpoint of two opaque sources.
 * The entry's `alpha`, or its value for `variant` when it names one per
 * variant, multiplies the token's own alpha.
 *
 * @param key - the VS Code colour key, used in error messages.
 * @param entry - the table entry for `key`.
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns lowercase `#rrggbb` when the final alpha rounds to byte 255,
 *   else `#rrggbbaa`.
 * @throws TypeError naming the key when `alpha` is not a finite number in
 *   `[0, 1]`, or a palette value is not `#rrggbb` / `#rrggbbaa`.
 * @throws Error naming the key and the token id when a token is not an own
 *   key of `palette`, or a mix operand is translucent.
 *
 * @example
 * ```ts
 * import { resolveWorkbenchColor } from "./color.js";
 *
 * resolveWorkbenchColor(
 *   "editor.selectionBackground",
 *   { token: "color.accent.default", alpha: 0.28 },
 *   { "color.accent.default": "#692746" },
 *   "light",
 * ); // "#69274647"
 * ```
 */
export function resolveWorkbenchColor(
  key: string,
  entry: WorkbenchColor,
  palette: Palette,
  variant: ThemeVariant,
): string {
  const source = typeof entry === "string" ? entry : entry.token;
  const alpha = typeof entry === "string" ? 1 : (entry.alpha ?? 1);
  const entryAlpha = typeof alpha === "number" ? alpha : alpha[variant];
  if (!Number.isFinite(entryAlpha) || entryAlpha < 0 || entryAlpha > 1) {
    throw new TypeError(
      `VS Code colour ${key} has alpha ${String(entryAlpha)}; it must be a finite number in [0, 1]`,
    );
  }
  const { r, g, b, a } = resolveSource(key, source, palette, variant);
  const alphaHex = byteHex(a * entryAlpha);
  const rgb = `#${byteHex(r)}${byteHex(g)}${byteHex(b)}`;
  return alphaHex === "ff" ? rgb : `${rgb}${alphaHex}`;
}
