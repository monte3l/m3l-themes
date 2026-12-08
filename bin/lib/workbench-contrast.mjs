/**
 * The contrast gate for the VS Code workbench text colours (decision 0005,
 * tracker: M3L-217).
 *
 * Every text pair in `TEXT_PAIRS` (`src/vscode/workbench-colors.ts`) must
 * reach the same 4.5:1 floor as the syntax colours, on the colours the built
 * themes actually ship. A translucent background layer is composited over the
 * layers below it, and a translucent text colour over the result, so the ratio
 * is the one a reader sees.
 */
import { contrastRatio, TEXT_FLOOR } from "./contrast.mjs";

/** The themes a pair is checked in when it names none, in report order. */
const THEMES = /** @type {const} */ (["light", "dark"]);

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i;

/** Parses `#rrggbb[aa]` into byte channels and an alpha in `[0, 1]`. */
function parseHex(hex) {
  const match = typeof hex === "string" ? HEX_RE.exec(hex) : null;
  if (match === null) {
    throw new TypeError(
      `not a #rrggbb or #rrggbbaa colour: ${JSON.stringify(hex)}`,
    );
  }
  const [r, g, b] = match.slice(1, 4).map((pair) => Number.parseInt(pair, 16));
  const a = match[4] === undefined ? 1 : Number.parseInt(match[4], 16) / 255;
  return { r, g, b, a };
}

/** A byte as two lowercase hex digits. */
const byteHex = (byte) => byte.toString(16).padStart(2, "0");

/**
 * Composites `fg` (`#rrggbb` or `#rrggbbaa`) over the opaque `bg`
 * (`#rrggbb`) and returns the opaque `#rrggbb` a reader sees. Each channel is
 * `Math.round(a * F + (1 - a) * B)`, with F and B bytes.
 */
export function compositeOver(fg, bg) {
  const top = parseHex(fg);
  const bottom = parseHex(bg);
  if (bottom.a !== 1) {
    throw new TypeError(`cannot composite over a translucent colour: ${bg}`);
  }
  const channel = (f, b) => byteHex(Math.round(top.a * f + (1 - top.a) * b));
  return `#${channel(top.r, bottom.r)}${channel(top.g, bottom.g)}${channel(top.b, bottom.b)}`;
}

/** The colour of `key` in one theme's `colors`, or a thrown error. */
function colorOf(colors, key, theme) {
  const value = Object.hasOwn(colors, key) ? colors[key] : undefined;
  if (typeof value !== "string") {
    throw new Error(`${theme}: workbench colour ${key} is not in the theme`);
  }
  return value;
}

/** The opaque colour a stack of background keys shows, bottom layer first. */
function backgroundHex(colors, keys, theme, fg) {
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new Error(
      `${theme}: the pair for ${fg} has an empty background stack; it needs at least one opaque bottom layer`,
    );
  }
  const [bottom, ...layers] = keys;
  const base = colorOf(colors, bottom, theme);
  if (parseHex(base).a !== 1) {
    throw new Error(
      `${theme}: background ${bottom} is the bottom layer, so it must be opaque, but it is ${base}`,
    );
  }
  let hex = base.slice(0, 7).toLowerCase();
  for (const key of layers)
    hex = compositeOver(colorOf(colors, key, theme), hex);
  return hex;
}

/**
 * Checks every text pair in each of its themes (light, then dark). `themes`
 * maps each theme to its workbench `colors` (key to hex). A pair passes at
 * `floor`, the 4.5:1 text floor unless given. Returns one result
 * per pair and theme, passing or not. Throws when a pair names a key a theme
 * lacks, its background stack is empty or its bottom layer is translucent,
 * because the pair
 * cannot be checked at all.
 */
export function checkWorkbenchContrast(themes, pairs, floor = TEXT_FLOOR) {
  const results = [];
  for (const pair of pairs) {
    for (const theme of THEMES) {
      if (pair.themes !== undefined && !pair.themes.includes(theme)) continue;
      const colors = themes[theme];
      if (colors === undefined) {
        throw new Error(`no workbench colours for the ${theme} theme`);
      }
      const bgHex = backgroundHex(colors, pair.bg, theme, pair.fg);
      const fgRaw = colorOf(colors, pair.fg, theme);
      const fgHex =
        parseHex(fgRaw).a === 1
          ? fgRaw.slice(0, 7).toLowerCase()
          : compositeOver(fgRaw, bgHex);
      const ratio = contrastRatio(fgHex, bgHex);
      results.push({
        theme,
        fg: pair.fg,
        bg: pair.bg.join(" + "),
        fgHex,
        bgHex,
        ratio,
        pass: ratio >= floor,
      });
    }
  }
  return results;
}
