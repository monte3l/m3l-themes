/**
 * The contrast gate for the file icon theme (decision 0006, tracker: M3L-58).
 *
 * Reads a generated file icon theme on its own, without the generator. The
 * base associations serve the dark colour themes and the `light` section the
 * light ones, so each glyph colour is checked against the M3L colour theme of
 * that kind, on each background in `FILE_ICON_BACKGROUNDS`
 * (`src/vscode-icons/themes.ts`), at the 3:1 floor for icons.
 */
import { ICON_FLOOR } from "./contrast.mjs";
import { checkWorkbenchContrast } from "./workbench-contrast.mjs";

/** The association fields that name one definition. */
const SLOTS = [
  "file",
  "folder",
  "folderExpanded",
  "rootFolder",
  "rootFolderExpanded",
];

/** The association fields that map many keys to definitions. */
const MAPS = ["languageIds", "fileExtensions", "fileNames"];

/** The section of the theme each colour theme kind reads. */
const SECTION_OF = { dark: (theme) => theme, light: (theme) => theme.light };

/**
 * The colour of every definition one colour theme kind uses, as
 * `{ definition ID: #rrggbb }`. Throws when the section is missing, or a
 * used definition is missing or has no `fontColor`, because the theme then
 * cannot be checked.
 */
export function fileIconColorsOf(theme, variant) {
  const section = SECTION_OF[variant]?.(theme);
  if (section === null || typeof section !== "object") {
    throw new Error(`the file icon theme has no ${variant} associations`);
  }
  const own = (field) =>
    Object.hasOwn(section, field) ? section[field] : undefined;
  const ids = new Set();
  for (const slot of SLOTS) {
    if (typeof own(slot) === "string") ids.add(own(slot));
  }
  for (const map of MAPS) {
    for (const id of Object.values(own(map) ?? {})) ids.add(id);
  }
  if (ids.size === 0) {
    throw new Error(`the file icon theme's ${variant} section uses no icons`);
  }
  const definitions = theme.iconDefinitions ?? {};
  const colors = {};
  for (const id of ids) {
    const definition = Object.hasOwn(definitions, id)
      ? definitions[id]
      : undefined;
    if (typeof definition?.fontColor !== "string") {
      throw new Error(
        `${variant}: icon definition ${id} is missing or has no fontColor`,
      );
    }
    colors[id] = definition.fontColor;
  }
  return colors;
}

/**
 * Checks every file icon colour on every background stack, in each theme.
 * `iconTheme` is the parsed file icon theme, `workbench` maps each theme to
 * the M3L colour theme's `colors`, and `backgrounds` lists the stacks of
 * workbench keys. Returns one result per colour, stack and theme, with the
 * icon's colour named `icon:<definition ID>`; a pass means 3:1 or more.
 */
export function checkFileIconContrast(iconTheme, workbench, backgrounds) {
  const themes = {};
  const pairs = [];
  for (const variant of ["light", "dark"]) {
    const icons = fileIconColorsOf(iconTheme, variant);
    const colors = { ...workbench[variant] };
    for (const [id, color] of Object.entries(icons)) {
      colors[`icon:${id}`] = color;
      for (const bg of backgrounds) {
        pairs.push({ fg: `icon:${id}`, bg, themes: [variant] });
      }
    }
    themes[variant] = colors;
  }
  return checkWorkbenchContrast(themes, pairs, ICON_FLOOR);
}
