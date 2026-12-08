/**
 * The Zed theme family (tracker: M3L-210). Most colours are VS Code workbench
 * colours, read through `WORKBENCH_COLORS` in `../vscode/workbench-colors.ts`,
 * so Zed and VS Code cannot drift apart; a token entry is used only where VS
 * Code has no matching key. Syntax colours come from the roles of decision
 * 0001, through `syntaxColors` in `../vscode/syntax.ts`.
 */
import { resolveWorkbenchColor } from "../vscode/color.js";
import type { Palette } from "../vscode/palette.js";
import { syntaxColors, type SyntaxRole } from "../vscode/syntax.js";
import {
  THEME_VARIANTS,
  themeName,
  type ThemeVariant,
} from "../vscode/theme.js";
import {
  WORKBENCH_COLORS,
  type TextPair,
  type WorkbenchColor,
} from "../vscode/workbench-colors.js";

/**
 * Where a Zed colour comes from: a string is a VS Code workbench key,
 * resolved through `WORKBENCH_COLORS`; `{ color }` is a token entry, used
 * only where VS Code has no matching key.
 *
 * @example
 * ```ts
 * import type { ZedSource } from "./theme.js";
 *
 * const text: ZedSource = "foreground";
 * const info: ZedSource = { color: "color.status.info.text" };
 * ```
 */
export type ZedSource = string | { readonly color: WorkbenchColor };

/**
 * Every Zed style colour the theme sets and where it comes from, in Zed
 * schema order. Every non-deprecated style key is here except
 * {@link ZED_UNSET_KEYS}.
 *
 * @example
 * ```ts
 * import { ZED_COLORS } from "./theme.js";
 *
 * ZED_COLORS["editor.background"]; // "editor.background"
 * ```
 */
export const ZED_COLORS: Readonly<Record<string, ZedSource>> = {
  border: "widget.border",
  "border.variant": "tab.border",
  "border.focused": "focusBorder",
  "border.selected": "inputOption.activeBorder",
  "border.transparent": "contrastBorder",
  "border.disabled": "window.inactiveBorder",
  "elevated_surface.background": "editorWidget.background",
  "surface.background": "sideBar.background",
  background: "titleBar.activeBackground",
  "element.background": "button.secondaryBackground",
  "element.hover": "list.hoverBackground",
  "element.active": "toolbar.activeBackground",
  "element.selected": "list.activeSelectionBackground",
  "element.disabled": "checkbox.disabled.background",
  "element.selection_background": "selection.background",
  "drop_target.background": "list.dropBackground",
  "drop_target.border": "panel.dropBorder",
  "ghost_element.background": "toolbar.hoverOutline",
  "ghost_element.hover": "toolbar.hoverBackground",
  "ghost_element.active": "toolbar.activeBackground",
  "ghost_element.selected": "list.activeSelectionBackground",
  "ghost_element.disabled": "toolbar.hoverOutline",
  text: "foreground",
  "text.muted": "descriptionForeground",
  "text.placeholder": "input.placeholderForeground",
  "text.disabled": "disabledForeground",
  "text.accent": "textLink.foreground",
  icon: "icon.foreground",
  "icon.muted": "editorLineNumber.foreground",
  "icon.disabled": "disabledForeground",
  "icon.placeholder": "editorLineNumber.foreground",
  "icon.accent": "textLink.foreground",
  "debugger.accent": "debugIcon.breakpointForeground",
  "status_bar.background": "statusBar.background",
  "title_bar.background": "titleBar.activeBackground",
  "title_bar.inactive_background": "titleBar.inactiveBackground",
  "toolbar.background": "breadcrumb.background",
  "tab_bar.background": "editorGroupHeader.tabsBackground",
  "tab.inactive_background": "tab.inactiveBackground",
  "tab.active_background": "tab.activeBackground",
  // Zed keeps syntax colours on a search match, where VS Code repaints the
  // text, so both matches are capped for syntax colours over the active line
  // (decision 0007, tracker: M3L-223).
  "search.match_background": {
    color: { token: "color.status.warning.border", alpha: 0.06 },
  },
  "search.active_match_background": {
    color: {
      token: "color.status.warning.border",
      alpha: { light: 0.11, dark: 0.12 },
    },
  },
  "panel.background": "panel.background",
  "panel.focused_border": "focusBorder",
  "panel.indent_guide": "tree.indentGuidesStroke",
  "panel.indent_guide_hover": "editorIndentGuide.activeBackground1",
  "panel.indent_guide_active": "editorIndentGuide.activeBackground1",
  "panel.overlay_background": "panel.background",
  "panel.overlay_hover": "list.hoverBackground",
  "pane.focused_border": "focusBorder",
  "pane_group.border": "editorGroup.border",
  "scrollbar.thumb.background": "scrollbarSlider.background",
  "scrollbar.thumb.hover_background": "scrollbarSlider.hoverBackground",
  "scrollbar.thumb.active_background": "scrollbarSlider.activeBackground",
  "scrollbar.thumb.border": "scrollbar.background",
  "scrollbar.track.background": "scrollbar.background",
  "scrollbar.track.border": "editorOverviewRuler.border",
  "minimap.thumb.background": "minimapSlider.background",
  "minimap.thumb.hover_background": "minimapSlider.hoverBackground",
  "minimap.thumb.active_background": "minimapSlider.activeBackground",
  "minimap.thumb.border": "scrollbar.background",
  "editor.foreground": "editor.foreground",
  "editor.code_lens.foreground": "editorCodeLens.foreground",
  "editor.background": "editor.background",
  "editor.gutter.background": "editorGutter.background",
  "editor.subheader.background": "sideBarSectionHeader.background",
  "editor.active_line.background": "editor.lineHighlightBackground",
  "editor.highlighted_line.background": "editor.rangeHighlightBackground",
  "editor.debugger_active_line.background":
    "editor.stackFrameHighlightBackground",
  "editor.line_number": "editorLineNumber.foreground",
  "editor.active_line_number": "editorLineNumber.activeForeground",
  "editor.hover_line_number": "editorLineNumber.activeForeground",
  "editor.invisible": "editorWhitespace.foreground",
  "editor.wrap_guide": "editorRuler.foreground",
  "editor.active_wrap_guide": "editorIndentGuide.activeBackground1",
  "editor.indent_guide": "editorIndentGuide.background1",
  "editor.indent_guide_active": "editorIndentGuide.activeBackground1",
  "editor.document_highlight.read_background": "editor.wordHighlightBackground",
  "editor.document_highlight.write_background":
    "editor.wordHighlightStrongBackground",
  "editor.document_highlight.bracket_background":
    "editorBracketMatch.background",
  "editor.diff_hunk.added.background": "diffEditor.insertedTextBackground",
  "editor.diff_hunk.added.hollow_background":
    "diffEditor.insertedLineBackground",
  "editor.diff_hunk.added.hollow_border":
    "editorGutter.addedSecondaryBackground",
  "editor.diff_hunk.deleted.background": "diffEditor.removedTextBackground",
  "editor.diff_hunk.deleted.hollow_background":
    "diffEditor.removedLineBackground",
  "editor.diff_hunk.deleted.hollow_border":
    "editorGutter.deletedSecondaryBackground",
  "terminal.background": "terminal.background",
  "terminal.foreground": "terminal.foreground",
  "terminal.ansi.background": "terminal.background",
  "terminal.bright_foreground": "terminal.foreground",
  "terminal.dim_foreground": "descriptionForeground",
  "terminal.ansi.black": "terminal.ansiBlack",
  "terminal.ansi.bright_black": "terminal.ansiBrightBlack",
  "terminal.ansi.dim_black": "terminal.ansiBlack",
  "terminal.ansi.red": "terminal.ansiRed",
  "terminal.ansi.bright_red": "terminal.ansiBrightRed",
  "terminal.ansi.dim_red": "terminal.ansiRed",
  "terminal.ansi.green": "terminal.ansiGreen",
  "terminal.ansi.bright_green": "terminal.ansiBrightGreen",
  "terminal.ansi.dim_green": "terminal.ansiGreen",
  "terminal.ansi.yellow": "terminal.ansiYellow",
  "terminal.ansi.bright_yellow": "terminal.ansiBrightYellow",
  "terminal.ansi.dim_yellow": "terminal.ansiYellow",
  "terminal.ansi.blue": "terminal.ansiBlue",
  "terminal.ansi.bright_blue": "terminal.ansiBrightBlue",
  "terminal.ansi.dim_blue": "terminal.ansiBlue",
  "terminal.ansi.magenta": "terminal.ansiMagenta",
  "terminal.ansi.bright_magenta": "terminal.ansiBrightMagenta",
  "terminal.ansi.dim_magenta": "terminal.ansiMagenta",
  "terminal.ansi.cyan": "terminal.ansiCyan",
  "terminal.ansi.bright_cyan": "terminal.ansiBrightCyan",
  "terminal.ansi.dim_cyan": "terminal.ansiCyan",
  "terminal.ansi.white": "terminal.ansiWhite",
  "terminal.ansi.bright_white": "terminal.ansiBrightWhite",
  "terminal.ansi.dim_white": "terminal.ansiWhite",
  "link_text.hover": "textLink.activeForeground",
  "version_control.added": "gitDecoration.addedResourceForeground",
  "version_control.deleted": "gitDecoration.deletedResourceForeground",
  "version_control.modified": "gitDecoration.modifiedResourceForeground",
  "version_control.renamed": "gitDecoration.renamedResourceForeground",
  "version_control.conflict": "gitDecoration.conflictingResourceForeground",
  "version_control.ignored": "gitDecoration.ignoredResourceForeground",
  "version_control.word_added": "diffEditor.insertedTextBackground",
  "version_control.word_deleted": "diffEditor.removedTextBackground",
  "version_control.conflict_marker.ours": "merge.currentHeaderBackground",
  "version_control.conflict_marker.theirs": "merge.incomingHeaderBackground",
  "vim.yank.background": "editor.selectionHighlightBackground",
  "vim.helix_jump_label.foreground": "errorForeground",
  conflict: { color: "color.status.warning.text" },
  "conflict.background": { color: "color.status.warning.surface" },
  "conflict.border": { color: "color.status.warning.border" },
  created: { color: "color.status.success.text" },
  "created.background": { color: "color.status.success.surface" },
  "created.border": { color: "color.status.success.border" },
  deleted: { color: "color.status.danger.text" },
  "deleted.background": { color: "color.status.danger.surface" },
  "deleted.border": { color: "color.status.danger.border" },
  error: { color: "color.status.danger.text" },
  "error.background": { color: "color.status.danger.surface" },
  "error.border": { color: "color.status.danger.border" },
  hidden: { color: "color.text.tertiary" },
  "hidden.background": { color: "color.surface.subtle" },
  "hidden.border": { color: "color.border.subtle" },
  hint: { color: "color.text.tertiary" },
  "hint.background": { color: "color.surface.subtle" },
  "hint.border": { color: "color.border.subtle" },
  ignored: { color: "color.text.tertiary" },
  "ignored.background": { color: "color.surface.subtle" },
  "ignored.border": { color: "color.border.subtle" },
  info: { color: "color.status.info.text" },
  "info.background": { color: "color.status.info.surface" },
  "info.border": { color: "color.status.info.border" },
  modified: { color: "color.status.info.text" },
  "modified.background": { color: "color.status.info.surface" },
  "modified.border": { color: "color.status.info.border" },
  predictive: { color: "color.text.tertiary" },
  "predictive.background": { color: "color.surface.subtle" },
  "predictive.border": { color: "color.border.subtle" },
  renamed: { color: "color.status.info.text" },
  "renamed.background": { color: "color.status.info.surface" },
  "renamed.border": { color: "color.status.info.border" },
  success: { color: "color.status.success.text" },
  "success.background": { color: "color.status.success.surface" },
  "success.border": { color: "color.status.success.border" },
  unreachable: { color: "color.text.tertiary" },
  "unreachable.background": { color: "color.surface.subtle" },
  "unreachable.border": { color: "color.border.subtle" },
  warning: { color: "color.status.warning.text" },
  "warning.background": { color: "color.status.warning.surface" },
  "warning.border": { color: "color.status.warning.border" },
};

/**
 * The Zed style keys the theme leaves out, in Zed schema order: the vim and
 * helix mode colours. Zed's default for them is transparent, which keeps
 * Zed's own mode colours.
 *
 * @example
 * ```ts
 * import { ZED_UNSET_KEYS } from "./theme.js";
 *
 * ZED_UNSET_KEYS.includes("vim.normal.background"); // true
 * ```
 */
export const ZED_UNSET_KEYS: readonly string[] = [
  "vim.normal.background",
  "vim.insert.background",
  "vim.replace.background",
  "vim.visual.background",
  "vim.visual_line.background",
  "vim.visual_block.background",
  "vim.helix_normal.background",
  "vim.helix_select.background",
  "vim.normal.foreground",
  "vim.insert.foreground",
  "vim.replace.foreground",
  "vim.visual.foreground",
  "vim.visual_line.foreground",
  "vim.visual_block.foreground",
  "vim.helix_normal.foreground",
  "vim.helix_select.foreground",
];

/**
 * Every Zed syntax highlight name the theme sets and the syntax role that
 * colours it.
 *
 * @example
 * ```ts
 * import { ZED_SYNTAX } from "./theme.js";
 *
 * ZED_SYNTAX["keyword"]; // "keyword"
 * ```
 */
export const ZED_SYNTAX: Readonly<Record<string, SyntaxRole>> = {
  attribute: "function",
  boolean: "constant",
  comment: "comment",
  "comment.doc": "comment",
  constant: "constant",
  // `as const`: TypeScript does not contextually type a key named
  // `constructor`, so the literal would widen to string.
  constructor: "type" as const,
  embedded: "foreground",
  emphasis: "foreground",
  "emphasis.strong": "foreground",
  enum: "type",
  function: "function",
  hint: "comment",
  keyword: "keyword",
  label: "keyword",
  link_text: "keyword",
  link_uri: "string",
  namespace: "type",
  number: "constant",
  operator: "punctuation",
  predictive: "comment",
  preproc: "keyword",
  primary: "foreground",
  property: "foreground",
  punctuation: "punctuation",
  "punctuation.bracket": "punctuation",
  "punctuation.delimiter": "punctuation",
  "punctuation.list_marker": "punctuation",
  "punctuation.markup": "punctuation",
  "punctuation.special": "punctuation",
  selector: "keyword",
  "selector.pseudo": "keyword",
  string: "string",
  "string.escape": "constant",
  "string.regex": "string",
  "string.special": "string",
  "string.special.symbol": "constant",
  tag: "keyword",
  "text.literal": "string",
  title: "keyword",
  type: "type",
  variable: "foreground",
  "variable.parameter": "foreground",
  "variable.special": "keyword",
  variant: "constant",
  "diff.plus": "string",
  "diff.minus": "invalid",
};

/**
 * The colours of one collaborator in Zed, as {@link ZedSource}s.
 *
 * @example
 * ```ts
 * import type { ZedPlayer } from "./theme.js";
 *
 * const local: ZedPlayer = {
 *   cursor: "editorCursor.foreground",
 *   background: "editorCursor.foreground",
 *   selection: "editor.selectionBackground",
 * };
 * ```
 */
export interface ZedPlayer {
  /** The cursor colour. */
  readonly cursor: ZedSource;
  /** The colour behind the player's name and avatar. */
  readonly background: ZedSource;
  /** The selection colour. */
  readonly selection: ZedSource;
}

/** A collaborator coloured by the `text` token of a status tone. */
function statusPlayer(tone: string): ZedPlayer {
  const token = `color.status.${tone}.text`;
  return {
    cursor: { color: token },
    background: { color: token },
    // Capped so syntax colours pass on it (decision 0007, tracker: M3L-223).
    selection: { color: { token, alpha: { light: 0.11, dark: 0.17 } } },
  };
}

/**
 * The Zed players in order: player 0 is the local user, in the editor cursor
 * and selection colours; the collaborators take the info, success, warning
 * and danger status colours.
 *
 * @example
 * ```ts
 * import { ZED_PLAYERS } from "./theme.js";
 *
 * ZED_PLAYERS[0]?.cursor; // "editorCursor.foreground"
 * ```
 */
export const ZED_PLAYERS: readonly ZedPlayer[] = [
  {
    cursor: "editorCursor.foreground",
    background: "editorCursor.foreground",
    selection: "editor.selectionBackground",
  },
  statusPlayer("info"),
  statusPlayer("success"),
  statusPlayer("warning"),
  statusPlayer("danger"),
];

type Layers = readonly [string, ...string[]];

/** The UI text colours checked on every UI background. */
const UI_TEXT = [
  "text",
  "text.muted",
  "text.placeholder",
  "text.accent",
  "link_text.hover",
] as const;

/** The UI backgrounds, bottom layer first. */
const UI_BG: readonly Layers[] = [
  ["background"],
  ["surface.background"],
  ["elevated_surface.background"],
  ["panel.background"],
  ["editor.background"],
  ["status_bar.background"],
  ["title_bar.background"],
  ["title_bar.inactive_background"],
  ["toolbar.background"],
  ["tab_bar.background"],
  ["tab.active_background"],
  ["tab.inactive_background"],
  ["editor.subheader.background"],
  ["panel.overlay_background"],
  ["panel.background", "element.background"],
  ["panel.background", "element.hover"],
  ["panel.background", "element.active"],
  ["panel.background", "element.selected"],
  ["panel.background", "ghost_element.hover"],
  ["panel.background", "ghost_element.active"],
  ["panel.background", "ghost_element.selected"],
  ["panel.overlay_hover"],
  ["elevated_surface.background", "element.hover"],
  ["elevated_surface.background", "element.selected"],
  ["elevated_surface.background", "ghost_element.hover"],
  ["elevated_surface.background", "ghost_element.selected"],
];

/** The Zed status colours, each with a `.background` and `.border`. */
const STATUS_NAMES = [
  "conflict",
  "created",
  "deleted",
  "error",
  "hidden",
  "hint",
  "ignored",
  "info",
  "modified",
  "predictive",
  "renamed",
  "success",
  "unreachable",
  "warning",
] as const;

/** The `version_control.*` text colours. */
const VERSION_CONTROL = [
  "added",
  "deleted",
  "modified",
  "renamed",
  "conflict",
  "ignored",
] as const;

/** The surfaces a status or version-control colour is checked on. */
const STATUS_BG: readonly Layers[] = [
  ["editor.background"],
  ["panel.background"],
  ["elevated_surface.background"],
  ["status_bar.background"],
];

/**
 * The highlights Zed draws under code that keeps its syntax colours. Zed
 * hides the active line while a selection is not empty, so each of these but
 * the selections is also checked over the active line.
 */
const CODE_HIGHLIGHTS = [
  "editor.highlighted_line.background",
  "editor.document_highlight.read_background",
  "editor.document_highlight.write_background",
  "editor.document_highlight.bracket_background",
  "editor.debugger_active_line.background",
  "search.match_background",
  "search.active_match_background",
] as const;

/**
 * The editor backgrounds syntax colours are checked on (decision 0007,
 * tracker: M3L-223): the plain editor, the active line, every code
 * highlight on its own and over the active line, and every player's
 * selection.
 */
const SYNTAX_BG: readonly Layers[] = [
  ["editor.background"],
  ["editor.background", "editor.active_line.background"],
  ...CODE_HIGHLIGHTS.flatMap((key): Layers[] => [
    ["editor.background", key],
    ["editor.background", "editor.active_line.background", key],
  ]),
  ...ZED_PLAYERS.map((_, index): Layers => [
    "editor.background",
    `players.${String(index)}.selection`,
  ]),
];

/** The editor backgrounds the editor foreground is checked on. */
const EDITOR_BG: readonly Layers[] = SYNTAX_BG;

/** The ANSI colours that carry text on the terminal background in both themes. */
const ANSI_TEXT = [
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "bright_black",
  "bright_red",
  "bright_green",
  "bright_yellow",
  "bright_blue",
  "bright_magenta",
  "bright_cyan",
] as const;

/** {@link ANSI_TEXT}, then the dim forms of its normal colours. */
const ANSI_CHECKED = [
  ...ANSI_TEXT,
  ...ANSI_TEXT.filter((c) => !c.startsWith("bright")).map((c) => `dim_${c}`),
];

/**
 * The text pairs of the Zed themes, as Zed style keys (`syntax.<name>` for a
 * syntax colour, `players.<N>.<field>` for a player), checked at 4.5:1 by
 * `pnpm check:contrast`. The background-side ANSI colours of decision 0004
 * (white in light, black in dark) are checked under the terminal foreground.
 *
 * @example
 * ```ts
 * import { ZED_TEXT_PAIRS } from "./theme.js";
 *
 * ZED_TEXT_PAIRS.some((p) => p.fg === "syntax.keyword"); // true
 * ```
 */
export const ZED_TEXT_PAIRS: readonly TextPair[] = [
  ...UI_TEXT.flatMap((fg) => UI_BG.map((bg) => ({ fg, bg }))),
  ...STATUS_NAMES.flatMap((s): TextPair[] => [
    ...STATUS_BG.map((bg) => ({ fg: s, bg })),
    { fg: s, bg: ["editor.background", `${s}.background`] },
    { fg: "text", bg: ["editor.background", `${s}.background`] },
  ]),
  ...VERSION_CONTROL.flatMap((s) =>
    STATUS_BG.map((bg) => ({ fg: `version_control.${s}`, bg })),
  ),
  ...EDITOR_BG.map((bg) => ({ fg: "editor.foreground", bg })),
  ...Object.keys(ZED_SYNTAX).flatMap((name) =>
    SYNTAX_BG.map((bg) => ({ fg: `syntax.${name}`, bg })),
  ),
  ...[
    "editor.line_number",
    "editor.active_line_number",
    "editor.hover_line_number",
  ].map((fg): TextPair => ({
    fg,
    bg: ["editor.background", "editor.gutter.background"],
  })),
  {
    fg: "editor.active_line_number",
    bg: [
      "editor.background",
      "editor.gutter.background",
      "editor.active_line.background",
    ],
  },
  { fg: "editor.code_lens.foreground", bg: ["editor.background"] },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "search.match_background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "search.active_match_background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "element.selection_background"],
  },
  { fg: "vim.helix_jump_label.foreground", bg: ["editor.background"] },
  ...[
    "terminal.foreground",
    "terminal.bright_foreground",
    "terminal.dim_foreground",
  ].flatMap((fg): TextPair[] => [
    { fg, bg: ["terminal.background"] },
    { fg, bg: ["terminal.ansi.background"] },
  ]),
  ...ANSI_CHECKED.map((c): TextPair => ({
    fg: `terminal.ansi.${c}`,
    bg: ["terminal.background"],
  })),
  { fg: "terminal.ansi.black", bg: ["terminal.background"], themes: ["light"] },
  {
    fg: "terminal.ansi.dim_black",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  { fg: "terminal.foreground", bg: ["terminal.ansi.white"], themes: ["light"] },
  {
    fg: "terminal.foreground",
    bg: ["terminal.ansi.dim_white"],
    themes: ["light"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.ansi.bright_white"],
    themes: ["light"],
  },
  { fg: "terminal.foreground", bg: ["terminal.ansi.black"], themes: ["dark"] },
  {
    fg: "terminal.foreground",
    bg: ["terminal.ansi.dim_black"],
    themes: ["dark"],
  },
  { fg: "terminal.ansi.white", bg: ["terminal.background"], themes: ["dark"] },
  {
    fg: "terminal.ansi.dim_white",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansi.bright_white",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
];

/**
 * The file name the Zed theme family is written to, under `zed/`.
 *
 * @example
 * ```ts
 * import { ZED_THEME_FILE } from "./theme.js";
 *
 * `zed/${ZED_THEME_FILE}`; // "zed/m3l.json"
 * ```
 */
export const ZED_THEME_FILE = "m3l.json";

/**
 * The name of the Zed theme family.
 *
 * @example
 * ```ts
 * import { ZED_FAMILY_NAME } from "./theme.js";
 *
 * ZED_FAMILY_NAME; // "M3L"
 * ```
 */
export const ZED_FAMILY_NAME = "M3L";

/**
 * One Zed syntax highlight style: a colour only, with no font style or
 * weight. Private to this module; it types the `syntax` entries of
 * {@link ZedTheme}.
 *
 * @example
 * ```ts
 * // within this module
 * const keyword: ZedSyntaxStyle = { color: "#4f1a33" };
 * ```
 */
interface ZedSyntaxStyle {
  /** The colour, `#rrggbb` or `#rrggbbaa`. */
  readonly color: string;
}

/**
 * One resolved Zed player entry. Private to this module; it types the
 * `players` entries of {@link ZedTheme}.
 *
 * @example
 * ```ts
 * // within this module
 * const local: ZedPlayerColors = {
 *   cursor: "#692746",
 *   background: "#692746",
 *   selection: "#69274647",
 * };
 * ```
 */
interface ZedPlayerColors {
  /** The cursor colour. */
  readonly cursor: string;
  /** The colour behind the player's name and avatar. */
  readonly background: string;
  /** The selection colour. */
  readonly selection: string;
}

/**
 * One theme of a Zed theme family.
 *
 * @example
 * ```ts
 * import { buildZedTheme, type ZedTheme } from "./theme.js";
 *
 * const theme: ZedTheme = buildZedTheme(palette, "dark");
 * theme.name; // "M3L Dark"
 * ```
 */
export interface ZedTheme {
  /** The display name, `M3L Light` or `M3L Dark`. */
  readonly name: string;
  /** Whether Zed lists the theme as light or dark. */
  readonly appearance: ThemeVariant;
  /**
   * The style colours in {@link ZED_COLORS} order, then `players`, then
   * `syntax`.
   */
  readonly style: Readonly<
    Record<
      string,
      | string
      | readonly ZedPlayerColors[]
      | Readonly<Record<string, ZedSyntaxStyle>>
    >
  >;
}

/**
 * A Zed theme family file: the light and dark themes together.
 *
 * @example
 * ```ts
 * import { buildZedThemeFamily, type ZedThemeFamily } from "./theme.js";
 *
 * const family: ZedThemeFamily = buildZedThemeFamily({ light, dark });
 * family.themes.length; // 2
 * ```
 */
export interface ZedThemeFamily {
  /** The Zed theme schema the file follows. */
  readonly $schema: "https://zed.dev/schema/themes/v0.2.0.json";
  /** The family name, {@link ZED_FAMILY_NAME}. */
  readonly name: typeof ZED_FAMILY_NAME;
  /** The theme author. */
  readonly author: "monte3l";
  /** The themes, light then dark. */
  readonly themes: readonly ZedTheme[];
}

/** The colour of `source`, or an error naming the Zed key it is for. */
function resolveSource(
  zedKey: string,
  source: ZedSource,
  palette: Palette,
  variant: ThemeVariant,
): string {
  if (typeof source !== "string") {
    return resolveWorkbenchColor(zedKey, source.color, palette, variant);
  }
  const entry = Object.hasOwn(WORKBENCH_COLORS, source)
    ? WORKBENCH_COLORS[source]
    : undefined;
  if (entry === undefined) {
    throw new Error(
      `Zed colour ${zedKey} reads workbench colour ${source}, which is not in WORKBENCH_COLORS`,
    );
  }
  return resolveWorkbenchColor(source, entry, palette, variant);
}

/**
 * Builds the Zed theme for `variant`: every {@link ZED_COLORS} colour, then
 * the {@link ZED_PLAYERS}, then the {@link ZED_SYNTAX} colours. A translucent
 * colour stays `#rrggbbaa`, because Zed reads alpha.
 *
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns the theme, ready for a {@link ZedThemeFamily}.
 * @throws Error naming the Zed key when its workbench key is missing; errors
 *   from `resolveWorkbenchColor` and `syntaxColors` propagate and name the
 *   token.
 *
 * @example
 * ```ts
 * import { buildZedTheme } from "./theme.js";
 * import { paletteFromTokens } from "../vscode/palette.js";
 *
 * const theme = buildZedTheme(
 *   paletteFromTokens(resolver.apply({ theme: "dark" })),
 *   "dark",
 * );
 * ```
 */
export function buildZedTheme(
  palette: Palette,
  variant: ThemeVariant,
): ZedTheme {
  const style: Record<string, ZedTheme["style"][string]> = {};
  for (const [zedKey, source] of Object.entries(ZED_COLORS)) {
    style[zedKey] = resolveSource(zedKey, source, palette, variant);
  }
  style["players"] = ZED_PLAYERS.map((player, index): ZedPlayerColors => ({
    cursor: resolveSource(
      `players.${index}.cursor`,
      player.cursor,
      palette,
      variant,
    ),
    background: resolveSource(
      `players.${index}.background`,
      player.background,
      palette,
      variant,
    ),
    selection: resolveSource(
      `players.${index}.selection`,
      player.selection,
      palette,
      variant,
    ),
  }));
  const roles = syntaxColors(palette, variant);
  style["syntax"] = Object.fromEntries(
    Object.entries(ZED_SYNTAX).map(([name, role]): [string, ZedSyntaxStyle] => [
      name,
      { color: roles[role] },
    ]),
  );
  return { name: themeName(variant), appearance: variant, style };
}

/**
 * Builds the Zed theme family file: both variants, light then dark.
 *
 * @param palette - each variant's palette, see `paletteFromTokens`.
 * @returns the family; write it as `JSON.stringify(family, null, 2)`.
 * @throws whatever {@link buildZedTheme} throws.
 *
 * @example
 * ```ts
 * import { buildZedThemeFamily } from "./theme.js";
 * import { paletteFromTokens } from "../vscode/palette.js";
 *
 * const family = buildZedThemeFamily({
 *   light: paletteFromTokens(resolver.apply({ theme: "light" })),
 *   dark: paletteFromTokens(resolver.apply({ theme: "dark" })),
 * });
 * ```
 */
export function buildZedThemeFamily(
  palette: Readonly<Record<ThemeVariant, Palette>>,
): ZedThemeFamily {
  return {
    $schema: "https://zed.dev/schema/themes/v0.2.0.json",
    name: ZED_FAMILY_NAME,
    author: "monte3l",
    themes: THEME_VARIANTS.map((variant) =>
      buildZedTheme(palette[variant], variant),
    ),
  };
}
