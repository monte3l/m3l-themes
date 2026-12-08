/**
 * The contrast gate for the Ghostty themes (tracker: M3L-207).
 *
 * Reads a generated Ghostty theme file on its own, without the generator, and
 * checks the pairs in `GHOSTTY_TEXT_PAIRS` (`src/ghostty/theme.ts`) at the
 * same 4.5:1 floor as the workbench pairs, through `checkWorkbenchContrast`.
 */
import { checkWorkbenchContrast } from "./workbench-contrast.mjs";

const LINE_RE = /^([a-z][a-z0-9-]*)\s*=\s*(\S+)$/;
const PALETTE_RE = /^(\d{1,3})=(#[0-9a-f]{6})$/i;
const HEX_RE = /^#[0-9a-f]{6}$/i;

/**
 * Parses the colour lines of a Ghostty theme into option to lowercase
 * `#rrggbb`, with palette entry N under `palette.N`. Blank lines and `#`
 * comments are skipped. Throws on a line it cannot read, a colour that is not
 * `#rrggbb`, or an option set twice, because a generated file has none.
 */
export function parseGhosttyTheme(text) {
  const colors = {};
  const lines = String(text).split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = LINE_RE.exec(line);
    if (match === null) {
      throw new Error(`line ${index + 1} is not "option = value": ${line}`);
    }
    let [, option, value] = match;
    if (option === "palette") {
      const entry = PALETTE_RE.exec(value);
      if (entry === null) {
        throw new Error(
          `line ${index + 1}: palette value is not N=#rrggbb: ${value}`,
        );
      }
      option = `palette.${Number(entry[1])}`;
      value = entry[2];
    }
    if (!HEX_RE.test(value)) {
      throw new Error(`line ${index + 1}: ${option} is not #rrggbb: ${value}`);
    }
    if (Object.hasOwn(colors, option)) {
      throw new Error(`line ${index + 1}: ${option} is set twice`);
    }
    colors[option] = value.toLowerCase();
  }
  return colors;
}

/**
 * Checks every Ghostty text pair in each of its themes. `themes` maps each
 * theme to the parsed theme file (see `parseGhosttyTheme`). Returns one
 * result per pair and theme; throws when a pair names an option a theme lacks.
 */
export function checkGhosttyContrast(themes, pairs) {
  return checkWorkbenchContrast(
    themes,
    pairs.map((pair) => ({ ...pair, bg: [pair.bg] })),
  );
}
