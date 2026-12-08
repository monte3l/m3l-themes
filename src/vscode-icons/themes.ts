/**
 * Builds the VS Code file icon theme and product icon theme from the
 * m3l-design glyph font (decision 0006, tracker: M3L-58).
 */
import type { Palette } from "../vscode/palette.js";
import type { ThemeVariant } from "../vscode/theme.js";
import { FILE_KINDS } from "./file-kinds.js";
import type { IconGlyph, IconManifest } from "./manifest.js";

/**
 * The file names the plugin writes under `vscode-icons/`. The VS Code
 * editor offers completion for a file whose name ends with these suffixes.
 *
 * @example
 * ```ts
 * import { ICON_THEME_FILES } from "./themes.js";
 *
 * ICON_THEME_FILES.file; // "m3l-icon-theme.json"
 * ```
 */
export const ICON_THEME_FILES = {
  file: "m3l-icon-theme.json",
  product: "m3l-product-icon-theme.json",
} as const;

/**
 * The token each file icon colour comes from: every glyph in
 * `color.text.secondary`, the workspace root folder in `color.accent.text`.
 *
 * @example
 * ```ts
 * import { FILE_ICON_COLOR_TOKENS } from "./themes.js";
 *
 * FILE_ICON_COLOR_TOKENS.root; // "color.accent.text"
 * ```
 */
export const FILE_ICON_COLOR_TOKENS = {
  glyph: "color.text.secondary",
  root: "color.accent.text",
} as const;

/**
 * The workbench backgrounds a file icon sits on, each a stack of VS Code
 * colour keys from the bottom (opaque) layer up. The contrast gate checks
 * every file icon colour on each one at 3:1, against the M3L colour themes.
 *
 * @example
 * ```ts
 * import { FILE_ICON_BACKGROUNDS } from "./themes.js";
 *
 * FILE_ICON_BACKGROUNDS[0]; // ["sideBar.background"]
 * ```
 */
export const FILE_ICON_BACKGROUNDS: readonly (readonly [
  string,
  ...string[],
])[] = [
  ["sideBar.background"],
  ["sideBar.background", "list.hoverBackground"],
  ["sideBar.background", "list.activeSelectionBackground"],
  ["sideBar.background", "list.inactiveSelectionBackground"],
  ["tab.activeBackground"],
  ["tab.inactiveBackground"],
  ["quickInput.background"],
];

/**
 * The codicon ID each `status` glyph replaces in the product icon theme.
 *
 * @example
 * ```ts
 * import { STATUS_CODICONS } from "./themes.js";
 *
 * STATUS_CODICONS.danger; // "error"
 * ```
 */
export const STATUS_CODICONS: Readonly<Record<string, string>> = {
  info: "info",
  success: "pass",
  warning: "warning",
  danger: "error",
};

/** The `files` glyph behind each fixed slot of the file icon theme. */
const FILE_SLOTS = {
  file: "file",
  folder: "folder",
  folderExpanded: "folder-open",
  rootFolder: "folder-root",
  rootFolderExpanded: "folder-root-open",
} as const;

type FileSlot = keyof typeof FILE_SLOTS;

/**
 * One glyph definition: the character in the icon font, and for a file icon
 * its colour.
 */
interface GlyphDefinition {
  /** A CSS escape of the code point, such as `\E004`. */
  readonly fontCharacter: string;
  /** The glyph colour, `#rrggbb`. File icon themes only. */
  readonly fontColor?: string;
}

/**
 * The file associations of one colour theme kind.
 */
interface FileIconAssociations extends Readonly<Record<FileSlot, string>> {
  /** Language ID to definition ID. */
  readonly languageIds: Readonly<Record<string, string>>;
  /** File extension to definition ID. */
  readonly fileExtensions: Readonly<Record<string, string>>;
  /** File name to definition ID. */
  readonly fileNames: Readonly<Record<string, string>>;
}

/**
 * The font section both icon theme documents share.
 */
interface IconFont {
  /** The font ID, the font family in `icons.json`. */
  readonly id: string;
  /** The font file, next to the theme document. */
  readonly src: readonly [{ readonly path: string; readonly format: "woff" }];
  readonly weight: "normal";
  readonly style: "normal";
  /** The glyph size relative to the row's font size. File icon themes only. */
  readonly size?: string;
}

/**
 * A VS Code file icon theme document. The base associations serve the dark
 * colour themes, and `light` the light ones.
 *
 * @example
 * ```ts
 * import type { FileIconTheme } from "./themes.js";
 *
 * declare const theme: FileIconTheme;
 * theme.light.file; // "_file_light"
 * ```
 */
export interface FileIconTheme extends FileIconAssociations {
  readonly fonts: readonly [IconFont];
  readonly iconDefinitions: Readonly<Record<string, GlyphDefinition>>;
  readonly light: FileIconAssociations;
}

/**
 * A VS Code product icon theme document.
 *
 * @example
 * ```ts
 * import type { ProductIconTheme } from "./themes.js";
 *
 * declare const theme: ProductIconTheme;
 * theme.iconDefinitions["error"]; // { fontCharacter: "\\E003" }
 * ```
 */
export interface ProductIconTheme {
  readonly fonts: readonly [IconFont];
  readonly iconDefinitions: Readonly<Record<string, GlyphDefinition>>;
}

/** The file icon colours of one theme variant, `#rrggbb`. */
type FileIconColors = Readonly<
  Record<keyof typeof FILE_ICON_COLOR_TOKENS, string>
>;

const OPAQUE_HEX_RE = /^#[0-9a-f]{6}$/;

/**
 * Reads the file icon colours of one variant from its palette. VS Code
 * accepts only `#rrggbb` for a glyph colour, so a translucent token is
 * refused rather than written.
 *
 * @param palette - the variant's palette.
 * @param variant - the variant, for the error message.
 * @returns the glyph and root folder colours.
 * @throws TypeError naming the token when it is missing or not opaque `#rrggbb`.
 *
 * @example
 * ```ts
 * import { fileIconColors } from "./themes.js";
 *
 * fileIconColors(palette, "dark").glyph; // "#cdc5c8"
 * ```
 */
export function fileIconColors(
  palette: Palette,
  variant: ThemeVariant,
): FileIconColors {
  const read = (role: keyof typeof FILE_ICON_COLOR_TOKENS): string => {
    const token = FILE_ICON_COLOR_TOKENS[role];
    const value = Object.hasOwn(palette, token) ? palette[token] : undefined;
    if (value === undefined || !OPAQUE_HEX_RE.test(value)) {
      throw new TypeError(
        `${variant}: file icon colour ${token} must be an opaque #rrggbb token (got ${value === undefined ? "nothing" : value})`,
      );
    }
    return value;
  };
  return { glyph: read("glyph"), root: read("root") };
}

/** The CSS escape VS Code puts in `content` for a code point. */
function fontCharacter(glyph: IconGlyph): string {
  return `\\${glyph.codepoint}`;
}

/** The font section, with the font file next to the theme document. */
function fontSection(manifest: IconManifest, size?: string): [IconFont] {
  return [
    {
      id: manifest.font.family,
      src: [{ path: `./${manifest.font.file}`, format: "woff" }],
      weight: "normal",
      style: "normal",
      ...(size === undefined ? {} : { size }),
    },
  ];
}

/** The manifest's glyphs by name, throwing when `name` is missing. */
function glyphNamed(
  byName: ReadonlyMap<string, IconGlyph>,
  name: string,
  group: string,
): IconGlyph {
  const glyph = byName.get(name);
  if (glyph?.group !== group) {
    throw new TypeError(
      `icons.json has no glyph ${name} in the ${group} group, which the icon themes need`,
    );
  }
  return glyph;
}

/**
 * Builds the file icon theme `m3l-icons`. Each `files` glyph fills its slot
 * (file, folder, open folder, root folder, open root folder), and each
 * {@link FILE_KINDS} entry maps its languages, extensions and file names to
 * its `kinds` glyph. Every glyph is drawn in the variant's
 * `color.text.secondary`, and the two root folder glyphs in
 * `color.accent.text`; the base associations use the dark colours and the
 * `light` section the light ones. A `kinds` glyph with no table entry gets a
 * definition but no association.
 *
 * @param manifest - the glyph manifest.
 * @param colors - the file icon colours of each variant, from {@link fileIconColors}.
 * @returns the theme document.
 * @throws TypeError when the manifest lacks a slot glyph or a glyph the table names.
 *
 * @example
 * ```ts
 * import { buildFileIconTheme, fileIconColors } from "./themes.js";
 *
 * const theme = buildFileIconTheme(manifest, {
 *   light: fileIconColors(light, "light"),
 *   dark: fileIconColors(dark, "dark"),
 * });
 * theme.languageIds["typescript"]; // "_file-code"
 * ```
 */
export function buildFileIconTheme(
  manifest: IconManifest,
  colors: Readonly<Record<ThemeVariant, FileIconColors>>,
): FileIconTheme {
  const byName = new Map(manifest.icons.map((glyph) => [glyph.name, glyph]));
  const rootGlyphs = new Set<string>([
    FILE_SLOTS.rootFolder,
    FILE_SLOTS.rootFolderExpanded,
  ]);
  const used: IconGlyph[] = [
    ...Object.values(FILE_SLOTS).map((name) =>
      glyphNamed(byName, name, "files"),
    ),
    ...manifest.icons.filter((glyph) => glyph.group === "kinds"),
  ];
  for (const kind of Object.keys(FILE_KINDS)) glyphNamed(byName, kind, "kinds");

  const suffixes: Readonly<Record<ThemeVariant, string>> = {
    dark: "",
    light: "_light",
  };
  const definitionId = (name: string, variant: ThemeVariant): string =>
    `_${name}${suffixes[variant]}`;

  const iconDefinitions: Record<string, GlyphDefinition> = {};
  for (const variant of ["dark", "light"] as const) {
    for (const glyph of used) {
      const role = rootGlyphs.has(glyph.name) ? "root" : "glyph";
      iconDefinitions[definitionId(glyph.name, variant)] = {
        fontCharacter: fontCharacter(glyph),
        fontColor: colors[variant][role],
      };
    }
  }

  const associations = (variant: ThemeVariant): FileIconAssociations => {
    const languageIds: Record<string, string> = {};
    const fileExtensions: Record<string, string> = {};
    const fileNames: Record<string, string> = {};
    for (const [kind, match] of Object.entries(FILE_KINDS)) {
      const id = definitionId(kind, variant);
      for (const key of match.languageIds) languageIds[key] = id;
      for (const key of match.fileExtensions) fileExtensions[key] = id;
      for (const key of match.fileNames) fileNames[key] = id;
    }
    return {
      file: definitionId(FILE_SLOTS.file, variant),
      folder: definitionId(FILE_SLOTS.folder, variant),
      folderExpanded: definitionId(FILE_SLOTS.folderExpanded, variant),
      rootFolder: definitionId(FILE_SLOTS.rootFolder, variant),
      rootFolderExpanded: definitionId(FILE_SLOTS.rootFolderExpanded, variant),
      languageIds,
      fileExtensions,
      fileNames,
    };
  };

  return {
    fonts: fontSection(manifest, "150%"),
    iconDefinitions,
    ...associations("dark"),
    light: associations("light"),
  };
}

/**
 * Builds the product icon theme `m3l-product-icons`: each `workbench` glyph
 * under its own name, which is its codicon ID, and each `status` glyph under
 * the codicon ID in {@link STATUS_CODICONS}. VS Code keeps its built-in
 * codicon for every ID the theme leaves out, so a status glyph with no entry
 * is skipped.
 *
 * @param manifest - the glyph manifest.
 * @returns the theme document.
 * @throws TypeError when a {@link STATUS_CODICONS} glyph is missing, or two
 *   glyphs claim one codicon ID.
 *
 * @example
 * ```ts
 * import { buildProductIconTheme } from "./themes.js";
 *
 * buildProductIconTheme(manifest).iconDefinitions["settings-gear"];
 * ```
 */
export function buildProductIconTheme(
  manifest: IconManifest,
): ProductIconTheme {
  const byName = new Map(manifest.icons.map((glyph) => [glyph.name, glyph]));
  for (const name of Object.keys(STATUS_CODICONS)) {
    glyphNamed(byName, name, "status");
  }
  const iconDefinitions: Record<string, GlyphDefinition> = {};
  const add = (id: string, glyph: IconGlyph): void => {
    if (Object.hasOwn(iconDefinitions, id)) {
      throw new TypeError(
        `two glyphs claim the codicon ID ${id}, the second is ${glyph.name}`,
      );
    }
    iconDefinitions[id] = { fontCharacter: fontCharacter(glyph) };
  };
  for (const glyph of manifest.icons) {
    if (glyph.group === "workbench") add(glyph.name, glyph);
    if (
      glyph.group === "status" &&
      Object.hasOwn(STATUS_CODICONS, glyph.name)
    ) {
      add(STATUS_CODICONS[glyph.name] ?? glyph.name, glyph);
    }
  }
  return { fonts: fontSection(manifest), iconDefinitions };
}
