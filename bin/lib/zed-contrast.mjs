/**
 * The contrast gate for the Zed themes (tracker: M3L-210).
 *
 * Reads a generated Zed theme family on its own, without the generator, and
 * checks the pairs in `ZED_TEXT_PAIRS` (`src/zed/theme.ts`) at the same
 * 4.5:1 floor as the workbench pairs, through `checkWorkbenchContrast`.
 */
import { checkWorkbenchContrast } from "./workbench-contrast.mjs";

const HEX_RE = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const APPEARANCES = ["light", "dark"];

/** Records `value` under `key`, or throws naming the theme and the key. */
function put(colors, appearance, key, value) {
  if (typeof value !== "string" || !HEX_RE.test(value)) {
    throw new Error(
      `${appearance}: ${key} is not #rrggbb or #rrggbbaa: ${JSON.stringify(value)}`,
    );
  }
  colors[key] = value.toLowerCase();
}

/** Flattens one theme's `style` into key to colour. */
function flattenStyle(style, appearance) {
  if (typeof style !== "object" || style === null) {
    throw new Error(`${appearance}: the theme has no style object`);
  }
  const colors = {};
  for (const [key, value] of Object.entries(style)) {
    if (key === "players") {
      if (!Array.isArray(value)) {
        throw new Error(`${appearance}: players is not an array`);
      }
      for (const [index, player] of value.entries()) {
        for (const field of ["cursor", "background", "selection"]) {
          put(colors, appearance, `players.${index}.${field}`, player?.[field]);
        }
      }
    } else if (key === "syntax") {
      if (typeof value !== "object" || value === null) {
        throw new Error(`${appearance}: syntax is not an object`);
      }
      for (const [name, highlight] of Object.entries(value)) {
        put(colors, appearance, `syntax.${name}`, highlight?.color);
      }
    } else {
      put(colors, appearance, key, value);
    }
  }
  return colors;
}

/**
 * Parses a Zed theme family and flattens each theme, keyed by its
 * `appearance`, into colour key to lowercase hex: every style colour, then
 * `players.N.cursor|background|selection` and `syntax.<name>`. Throws on
 * invalid JSON, a `themes` that is not an array, a colour that is not
 * `#rrggbb[aa]`, or an appearance that is missing, unknown or repeated.
 */
export function parseZedThemeFamily(text) {
  const family = JSON.parse(String(text));
  if (!Array.isArray(family?.themes)) {
    throw new Error("the Zed theme family has no themes array");
  }
  const themes = {};
  for (const theme of family.themes) {
    const appearance = theme?.appearance;
    if (!APPEARANCES.includes(appearance)) {
      throw new Error(
        `a Zed theme has appearance ${JSON.stringify(appearance)}; expected light or dark`,
      );
    }
    if (Object.hasOwn(themes, appearance)) {
      throw new Error(`the Zed theme family has two ${appearance} themes`);
    }
    themes[appearance] = flattenStyle(theme.style, appearance);
  }
  for (const appearance of APPEARANCES) {
    if (!Object.hasOwn(themes, appearance)) {
      throw new Error(`the Zed theme family has no ${appearance} theme`);
    }
  }
  return themes;
}

/**
 * Checks every Zed text pair in each of its themes. `themes` is the result of
 * `parseZedThemeFamily`. Returns one result per pair and theme; throws when a
 * pair names a colour a theme lacks.
 */
export function checkZedContrast(themes, pairs) {
  return checkWorkbenchContrast(themes, pairs);
}
