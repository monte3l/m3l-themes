/**
 * The contrast gate for the theme's syntax colours (tracker: M3L-52).
 *
 * Every syntax role the themes paint text with must reach 4.5:1 (WCAG 2.2
 * AA for text) on every surface that text can sit on, in both the light and
 * the dark theme. The role-to-token table is the syntax colour mapping
 * (tracker: M3L-6). The generator reads the same table, so a role is added
 * or changed here, never in a generated theme file.
 *
 * The ratio uses the method in `design/source/foundations/contrast.md`, on
 * the published hex value of each token, so the numbers match that file.
 * Tokens are resolved with the vendored m3l-design resolver, so a re-sync
 * that renames, removes or darkens a token fails here.
 */
import path from "node:path";
import {
  DesignTokenError,
  isColorValue,
  loadDesignSystem,
  requireLeafValue,
  resolveTheme,
} from "../../design/source/lib/design-tokens.mjs";

/** The WCAG 2.2 AA floor for text, the floor `contrast.md` checks text at. */
export const TEXT_FLOOR = 4.5;

/**
 * The WCAG 2.2 AA floor for icons and other UI graphics, the floor
 * `contrast.md` checks icons at (tracker: M3L-58).
 */
export const ICON_FLOOR = 3;

/** The themes every target ships, as named by the `theme` modifier. */
const THEMES = /** @type {const} */ (["light", "dark"]);

/**
 * Each syntax role and the token it is painted with. A string is the same
 * token in both themes. An object names one token per theme, for a role
 * with no semantic token (only `type`).
 */
export const SYNTAX_ROLES = Object.freeze({
  foreground: "color.text.primary",
  punctuation: "color.text.secondary",
  comment: "color.text.tertiary",
  keyword: "color.accent.text",
  type: Object.freeze({ light: "color.wine.600", dark: "color.wine.300" }),
  function: "color.status.info.text",
  string: "color.status.success.text",
  constant: "color.status.warning.text",
  invalid: "color.status.danger.text",
});

/** Every surface text can sit on, as listed in `contrast.md`. */
export const SURFACES = Object.freeze([
  "color.surface.default",
  "color.surface.subtle",
  "color.surface.sunken",
  "color.surface.raised",
  "color.surface.hover",
  "color.surface.selected",
  "color.surface.code",
]);

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** Linearises one sRGB channel (0 to 1), per WCAG 2.2. */
function linearise(channel) {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

/**
 * The WCAG 2.2 relative luminance of a six-digit hex colour (`#rrggbb`).
 * Throws a `TypeError` for anything else, including a hex with alpha.
 */
export function relativeLuminance(hex) {
  const match = typeof hex === "string" ? HEX_RE.exec(hex) : null;
  if (match === null) {
    throw new TypeError(`not a six-digit hex colour: ${JSON.stringify(hex)}`);
  }
  const [r, g, b] = match
    .slice(1)
    .map((pair) => linearise(Number.parseInt(pair, 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2.2 contrast ratio of two hex colours, in either order. */
export function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Loads the m3l-design tokens in `dtcgDir` and resolves them once per theme.
 * Returns a fresh tree on every call, so a caller may change it.
 */
export async function loadThemes(dtcgDir) {
  const system = await loadDesignSystem(path.resolve(dtcgDir));
  return Object.fromEntries(
    THEMES.map((theme) => [theme, resolveTheme(system, theme, "default")]),
  );
}

/** The opaque hex of the colour token at `dottedPath`, or a thrown error. */
function opaqueHex(tree, dottedPath, theme) {
  const value = requireLeafValue(tree, dottedPath);
  if (!isColorValue(value)) {
    throw new DesignTokenError(`${theme}: ${dottedPath} is not a colour token`);
  }
  if (typeof value.alpha === "number" && value.alpha < 1) {
    throw new DesignTokenError(
      `${theme}: ${dottedPath} is translucent, so its contrast depends on what is under it`,
    );
  }
  return value.hex.toLowerCase();
}

/** The token a role uses in one theme. */
function roleToken(role, theme) {
  const token = SYNTAX_ROLES[role];
  return typeof token === "string" ? token : token[theme];
}

/**
 * Checks every syntax role against every surface, in every theme. Returns
 * one result per pair, passing or not, in role, then surface order. Throws
 * when a token is missing or not an opaque colour, because the pair cannot
 * be checked at all.
 */
export function checkSyntaxContrast(themes) {
  const results = [];
  for (const theme of THEMES) {
    const tree = themes[theme];
    if (tree === undefined) {
      throw new DesignTokenError(`no resolved tokens for the ${theme} theme`);
    }
    for (const role of Object.keys(SYNTAX_ROLES)) {
      const token = roleToken(role, theme);
      const fg = opaqueHex(tree, token, theme);
      for (const surface of SURFACES) {
        const bg = opaqueHex(tree, surface, theme);
        const ratio = contrastRatio(fg, bg);
        results.push({
          theme,
          role,
          token,
          surface,
          fg,
          bg,
          ratio,
          pass: ratio >= TEXT_FLOOR,
        });
      }
    }
  }
  return results;
}
