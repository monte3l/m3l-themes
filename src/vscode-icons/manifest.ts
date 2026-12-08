/**
 * Reads the m3l-design glyph manifest, `design/source/icons/icons.json`
 * (decision 0006, tracker: M3L-58).
 */

/**
 * One glyph of the set: its name, its group and its code point in the icon
 * font, as four to six uppercase or lowercase hex digits.
 *
 * @example
 * ```ts
 * import type { IconGlyph } from "./manifest.js";
 *
 * const glyph: IconGlyph = { name: "file", group: "files", codepoint: "E004" };
 * ```
 */
export interface IconGlyph {
  /** The glyph's name, such as `file-code` or `settings-gear`. */
  readonly name: string;
  /** The group it belongs to: `status`, `files`, `kinds` or `workbench`. */
  readonly group: string;
  /** Its code point in the font, as hex digits without a prefix. */
  readonly codepoint: string;
}

/**
 * The parts of `icons.json` the icon themes read.
 *
 * @example
 * ```ts
 * import type { IconManifest } from "./manifest.js";
 *
 * const manifest: IconManifest = {
 *   font: { family: "m3l-icons", file: "m3l-icons.woff" },
 *   icons: [{ name: "file", group: "files", codepoint: "E004" }],
 * };
 * ```
 */
export interface IconManifest {
  /** The icon font: its family name and its file name next to the manifest. */
  readonly font: { readonly family: string; readonly file: string };
  /** Every glyph, in manifest order. */
  readonly icons: readonly IconGlyph[];
}

const CODEPOINT_RE = /^[0-9a-f]{4,6}$/i;
const FAMILY_RE = /^[\w-]+$/;
const WOFF_FILE_RE = /^[\w-]+\.woff$/;

/** Reads an own property of an unknown value, or `undefined` when absent. */
function ownField(value: unknown, field: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return Object.hasOwn(value, field)
    ? (value as Record<string, unknown>)[field]
    : undefined;
}

/** A short, safe rendering of a rejected value for an error message. */
function describe(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === null) return "null";
  if (Array.isArray(value)) return "an array";
  return typeof value;
}

/** Reads a string field that must match `pattern`, or throws naming `where`. */
function stringField(
  value: unknown,
  field: string,
  where: string,
  pattern?: RegExp,
): string {
  const found = ownField(value, field);
  if (typeof found !== "string" || (pattern && !pattern.test(found))) {
    throw new TypeError(
      `icons.json: ${where}.${field} is not valid (got ${describe(found)})`,
    );
  }
  return found;
}

/**
 * Validates the parsed `icons.json` and keeps the fields the icon themes
 * read. The font must be a WOFF file name with no folder, every glyph needs
 * a name, a group and a hex code point, and no name or code point may repeat.
 *
 * @param json - the parsed manifest.
 * @returns the font and the glyphs, in manifest order.
 * @throws TypeError naming the field when the manifest does not have that shape.
 *
 * @example
 * ```ts
 * import { readFileSync } from "node:fs";
 * import { parseIconManifest } from "./manifest.js";
 *
 * const manifest = parseIconManifest(
 *   JSON.parse(readFileSync("design/source/icons/icons.json", "utf8")),
 * );
 * manifest.font.file; // "m3l-icons.woff"
 * ```
 */
export function parseIconManifest(json: unknown): IconManifest {
  const font = ownField(json, "font");
  const family = stringField(font, "family", "font", FAMILY_RE);
  const file = stringField(font, "file", "font", WOFF_FILE_RE);
  const icons = ownField(json, "icons");
  if (!Array.isArray(icons) || icons.length === 0) {
    throw new TypeError(
      `icons.json: icons is not a non-empty array (got ${describe(icons)})`,
    );
  }
  const names = new Set<string>();
  const codepoints = new Set<string>();
  const glyphs = icons.map((icon: unknown, index): IconGlyph => {
    const where = `icons[${index}]`;
    const name = stringField(icon, "name", where, /^[a-z0-9-]+$/);
    const group = stringField(icon, "group", where, /^[a-z]+$/);
    const codepoint = stringField(icon, "codepoint", where, CODEPOINT_RE);
    if (names.has(name)) {
      throw new TypeError(`icons.json: the name ${name} is listed twice`);
    }
    const point = codepoint.toUpperCase();
    if (codepoints.has(point)) {
      throw new TypeError(
        `icons.json: the code point ${point} is listed twice`,
      );
    }
    names.add(name);
    codepoints.add(point);
    return { name, group, codepoint: point };
  });
  return { font: { family, file }, icons: glyphs };
}
