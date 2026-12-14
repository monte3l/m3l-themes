/**
 * Every documented VS Code workbench colour key and the m3l token it is
 * painted with (decision 0005, tracker: M3L-217), plus the text pairs the
 * contrast gate checks. The key list is `vscode/color-keys.json`, copied from
 * the VS Code theme colour reference.
 */
import { SYNTAX_ROLE_NAMES } from "./syntax.js";
import type { ThemeVariant } from "./theme.js";

/**
 * Where a workbench colour comes from: an m3l token id, one source per theme
 * variant, or the OKLab midpoint of two opaque sources (decision 0004).
 *
 * @example
 * ```ts
 * import type { TokenSource } from "./workbench-colors.js";
 *
 * const cyan: TokenSource = {
 *   light: { mix: ["color.blue.700", "color.green.700"] },
 *   dark: { mix: ["color.blue.300", "color.green.300"] },
 * };
 * ```
 */
export type TokenSource =
  | string
  | { readonly light: TokenSource; readonly dark: TokenSource }
  | { readonly mix: readonly [TokenSource, TokenSource] };

/**
 * The alpha of a translucent {@link WorkbenchColor}: one value in `[0, 1]`
 * for both theme variants, or one per variant. A highlight that syntax
 * colours sit on takes one per variant when the two themes cap it at
 * different strengths (decision 0007, tracker: M3L-223).
 *
 * @example
 * ```ts
 * import type { WorkbenchAlpha } from "./workbench-colors.js";
 *
 * const selection: WorkbenchAlpha = { light: 0.11, dark: 0.22 };
 * ```
 */
export type WorkbenchAlpha =
  number | { readonly light: number; readonly dark: number };

/**
 * One {@link WORKBENCH_COLORS} entry: a bare token id, or a
 * {@link TokenSource} with an optional {@link WorkbenchAlpha} that multiplies
 * the token's own alpha.
 *
 * @example
 * ```ts
 * import type { WorkbenchColor } from "./workbench-colors.js";
 *
 * const selection: WorkbenchColor = {
 *   token: "color.accent.default",
 *   alpha: { light: 0.11, dark: 0.22 },
 * };
 * ```
 */
export type WorkbenchColor =
  string | { readonly token: TokenSource; readonly alpha?: WorkbenchAlpha };

/**
 * A text colour and the background it sits on, checked at 4.5:1.
 *
 * @example
 * ```ts
 * import type { TextPair } from "./workbench-colors.js";
 *
 * const pair: TextPair = {
 *   fg: "foreground",
 *   bg: ["notebook.editorBackground", "notebook.focusedCellBackground"],
 * };
 * ```
 */
export interface TextPair {
  /** The workbench key of the text colour. */
  readonly fg: string;
  /**
   * The workbench keys of the background, from the bottom (opaque) layer up;
   * each later layer is composited over the ones below it.
   */
  readonly bg: readonly [string, ...string[]];
  /** The themes the pair is checked in; absent means both. */
  readonly themes?: readonly ThemeVariant[];
}

/**
 * Every VS Code workbench colour key and the m3l token that paints it, in
 * emission order, grouped as the VS Code theme colour reference groups them.
 *
 * @example
 * ```ts
 * import { WORKBENCH_COLORS } from "./workbench-colors.js";
 *
 * WORKBENCH_COLORS["editor.background"]; // "color.surface.default"
 * ```
 */
export const WORKBENCH_COLORS: Readonly<Record<string, WorkbenchColor>> = {
  // Contrast colors
  contrastActiveBorder: { token: "color.border.default", alpha: 0 },
  contrastBorder: { token: "color.border.default", alpha: 0 },
  // Base colors
  focusBorder: "color.focus.ring",
  foreground: "color.text.primary",
  disabledForeground: "color.text.disabled",
  "widget.border": "color.border.default",
  "widget.shadow": "color.overlay.scrim",
  "selection.background": { token: "color.accent.default", alpha: 0.28 },
  descriptionForeground: "color.text.secondary",
  errorForeground: "color.status.danger.text",
  "icon.foreground": "color.text.secondary",
  "sash.hoverBorder": "color.focus.ring",
  // Window border
  "window.activeBorder": "color.border.default",
  "window.inactiveBorder": "color.border.subtle",
  // Modern UI colors
  "surface.background": "color.surface.raised",
  "surface.foreground": "color.text.primary",
  "surface.border": "color.border.default",
  "editor.border": "color.border.default",
  "modernPanel.border": "color.border.default",
  "modernSash.gripForeground": "color.text.tertiary",
  "modernTab.activeBackground": "color.surface.default",
  "modernTab.activeForeground": "color.text.primary",
  "modernTab.hoverBackground": "color.surface.hover",
  "modernTab.hoverForeground": "color.text.primary",
  "modernEditorTab.activeBackground": "color.surface.default",
  "modernEditorTab.activeActionBackground": "color.surface.hover",
  "modernEditorTab.activeForeground": "color.text.primary",
  "modernEditorTab.inactiveBackground": "color.surface.subtle",
  "modernEditorTab.hoverBackground": "color.surface.hover",
  "modernEditorTab.hoverActionBackground": "color.surface.hover",
  "modernEditorTab.hoverForeground": "color.text.primary",
  "modernEditorTab.activeHoverBackground": "color.surface.hover",
  "modernEditorTab.activeHoverActionBackground": "color.surface.hover",
  "modernEditorTab.selectedActionBackground": "color.surface.selected",
  "modernActivityBar.background": "color.surface.sunken",
  "modernActivityBar.inactiveBackground": "color.surface.sunken",
  "modernActivityBarItem.activeBackground": "color.surface.selected",
  "modernActivityBarItem.activeForeground": "color.accent.text",
  "modernActivityBarItem.hoverBackground": "color.surface.hover",
  "modernActivityBarItem.hoverForeground": "color.text.primary",
  "modernActivityBar.border": "color.border.default",
  "modernUI.shellBackground": "color.surface.sunken",
  "modernUI.inactiveShellBackground": "color.surface.sunken",
  // Text colors
  "textBlockQuote.background": "color.surface.subtle",
  "textBlockQuote.border": "color.accent.tint-border",
  "textCodeBlock.background": "color.surface.code",
  "textLink.activeForeground": "link.fg-hover",
  "textLink.foreground": "link.fg",
  "textPreformat.foreground": "color.text.primary",
  "textPreformat.background": "color.surface.sunken",
  "textPreformat.border": "color.border.subtle",
  "textSeparator.foreground": "color.border.default",
  // Action colors
  "toolbar.hoverBackground": "color.surface.hover",
  "toolbar.hoverOutline": { token: "color.border.default", alpha: 0 },
  "toolbar.activeBackground": "color.surface.selected",
  "editorActionList.background": "color.surface.raised",
  "editorActionList.foreground": "color.text.primary",
  "editorActionList.focusForeground": "color.text.primary",
  "editorActionList.focusBackground": "color.surface.selected",
  // Button control
  "button.background": "button.primary.bg",
  "button.foreground": "button.primary.fg",
  "button.border": { token: "color.border.default", alpha: 0 },
  "button.separator": { token: "color.text.on-accent", alpha: 0.4 },
  "button.hoverBackground": "button.primary.bg-hover",
  "button.secondaryForeground": "button.secondary.fg",
  "button.secondaryBackground": "button.secondary.bg",
  "button.secondaryHoverBackground": "button.secondary.bg-hover",
  "button.secondaryBorder": "button.secondary.border",
  "checkbox.background": "input.bg",
  "checkbox.foreground": "color.text.primary",
  "checkbox.disabled.background": "color.surface.sunken",
  "checkbox.disabled.foreground": "color.text.disabled",
  "checkbox.border": "input.border",
  "checkbox.selectBackground": "color.surface.raised",
  "checkbox.selectBorder": "color.focus.ring",
  "radio.activeForeground": "color.text.on-accent",
  "radio.activeBackground": "color.accent.default",
  "radio.activeBorder": "color.accent.default",
  "radio.inactiveForeground": "color.text.primary",
  "radio.inactiveBackground": "input.bg",
  "radio.inactiveBorder": "input.border",
  "radio.inactiveHoverBackground": "color.surface.hover",
  // Dropdown control
  "dropdown.background": "input.bg",
  "dropdown.listBackground": "color.surface.raised",
  "dropdown.border": "input.border",
  "dropdown.foreground": "input.fg",
  // Input control
  "input.background": "input.bg",
  "input.border": "input.border",
  "input.foreground": "input.fg",
  "input.placeholderForeground": "input.placeholder",
  "inputOption.activeBackground": "color.accent.tint",
  "inputOption.activeBorder": "color.accent.default",
  "inputOption.activeForeground": "color.accent.text",
  "inputOption.hoverBackground": "color.surface.hover",
  "inputValidation.errorBackground": "color.status.danger.surface",
  "inputValidation.errorForeground": "color.status.danger.text",
  "inputValidation.errorBorder": "color.status.danger.border",
  "inputValidation.infoBackground": "color.status.info.surface",
  "inputValidation.infoForeground": "color.status.info.text",
  "inputValidation.infoBorder": "color.status.info.border",
  "inputValidation.warningBackground": "color.status.warning.surface",
  "inputValidation.warningForeground": "color.status.warning.text",
  "inputValidation.warningBorder": "color.status.warning.border",
  // Scrollbar control
  "scrollbar.background": { token: "color.border.default", alpha: 0 },
  "scrollbar.shadow": "color.overlay.scrim",
  "scrollbarSlider.activeBackground": {
    token: "color.text.tertiary",
    alpha: 0.6,
  },
  "scrollbarSlider.background": { token: "color.text.tertiary", alpha: 0.3 },
  "scrollbarSlider.hoverBackground": {
    token: "color.text.tertiary",
    alpha: 0.45,
  },
  // Badge
  "badge.foreground": "badge.neutral.fg",
  "badge.background": "badge.neutral.bg",
  // Progress bar
  "progressBar.background": "color.accent.default",
  // Lists and trees
  "list.activeSelectionBackground": "color.surface.selected",
  "list.activeSelectionForeground": "color.text.primary",
  "list.activeSelectionIconForeground": "color.accent.text",
  "list.dropBackground": { token: "color.accent.default", alpha: 0.2 },
  "list.focusBackground": "color.surface.selected",
  "list.focusForeground": "color.text.primary",
  "list.focusHighlightForeground": "color.accent.text",
  "list.focusOutline": "color.focus.ring",
  "list.focusAndSelectionOutline": "color.focus.ring",
  "list.highlightForeground": "color.accent.text",
  "list.hoverBackground": "color.surface.hover",
  "list.hoverForeground": "color.text.primary",
  "list.inactiveSelectionBackground": "color.surface.hover",
  "list.inactiveSelectionForeground": "color.text.primary",
  "list.inactiveSelectionIconForeground": "color.text.secondary",
  "list.inactiveFocusBackground": "color.surface.hover",
  "list.inactiveFocusOutline": "color.border.default",
  "list.invalidItemForeground": "color.status.danger.text",
  "list.errorForeground": "color.status.danger.text",
  "list.warningForeground": "color.status.warning.text",
  "listFilterWidget.background": "color.surface.raised",
  "listFilterWidget.outline": "color.focus.ring",
  "listFilterWidget.noMatchesOutline": "color.status.danger.border",
  "listFilterWidget.shadow": "color.overlay.scrim",
  "list.filterMatchBackground": {
    token: "color.status.warning.border",
    alpha: 0,
  },
  "list.filterMatchBorder": "color.status.warning.border",
  "list.deemphasizedForeground": "color.text.tertiary",
  "list.dropBetweenBackground": "color.accent.default",
  "tree.indentGuidesStroke": "color.border.default",
  "tree.inactiveIndentGuidesStroke": "color.border.subtle",
  "tree.tableColumnsBorder": "color.border.default",
  "tree.tableOddRowsBackground": { token: "color.text.primary", alpha: 0.04 },
  // Activity Bar
  "activityBar.background": "color.surface.sunken",
  "activityBar.dropBorder": "color.focus.ring",
  "activityBar.foreground": "color.text.primary",
  "activityBar.inactiveForeground": "color.text.tertiary",
  "activityBar.border": "color.border.default",
  "activityBarBadge.background": "color.accent.default",
  "activityBarBadge.foreground": "color.text.on-accent",
  "activityBar.activeBorder": "color.accent.default",
  "activityBar.activeBackground": { token: "color.accent.default", alpha: 0 },
  "activityBar.activeFocusBorder": "color.focus.ring",
  "activityBarTop.foreground": "color.text.primary",
  "activityBarTop.activeBorder": "color.accent.default",
  "activityBarTop.inactiveForeground": "color.text.tertiary",
  "activityBarTop.dropBorder": "color.focus.ring",
  "activityBarTop.background": { token: "color.accent.default", alpha: 0 },
  "activityBarTop.activeBackground": {
    token: "color.accent.default",
    alpha: 0,
  },
  "activityWarningBadge.foreground": "color.text.primary",
  "activityWarningBadge.background": "color.status.warning.surface",
  "activityErrorBadge.foreground": "color.status.danger.text",
  "activityErrorBadge.background": "color.status.danger.surface",
  // Profiles
  "profileBadge.background": "badge.neutral.bg",
  "profileBadge.foreground": "badge.neutral.fg",
  "profiles.sashBorder": "color.border.default",
  // Side Bar
  "sideBar.background": "color.surface.subtle",
  "sideBar.foreground": "color.text.primary",
  "sideBar.border": "color.border.default",
  "sideBar.dropBackground": { token: "color.accent.default", alpha: 0.2 },
  "sideBarTitle.foreground": "color.text.secondary",
  "sideBarSectionHeader.background": "color.surface.subtle",
  "sideBarSectionHeader.foreground": "color.text.primary",
  "sideBarSectionHeader.border": "color.border.subtle",
  "sideBarActivityBarTop.border": "color.border.subtle",
  "sideBarTitle.background": "color.surface.subtle",
  "sideBarTitle.border": "color.border.subtle",
  "sideBarStickyScroll.background": "color.surface.subtle",
  "sideBarStickyScroll.border": "color.border.subtle",
  "sideBarStickyScroll.shadow": "color.overlay.scrim",
  // Minimap
  "minimap.findMatchHighlight": {
    token: "color.status.warning.border",
    alpha: 0.6,
  },
  "minimap.selectionHighlight": { token: "color.accent.default", alpha: 0.5 },
  "minimap.errorHighlight": { token: "color.status.danger.border", alpha: 0.7 },
  "minimap.warningHighlight": {
    token: "color.status.warning.border",
    alpha: 0.7,
  },
  "minimap.background": "color.surface.default",
  "minimap.selectionOccurrenceHighlight": {
    token: "color.accent.default",
    alpha: 0.3,
  },
  "minimap.foregroundOpacity": { token: "color.text.primary", alpha: 0.75 },
  "minimap.infoHighlight": { token: "color.status.info.border", alpha: 0.7 },
  "minimap.chatEditHighlight": {
    token: "color.status.info.border",
    alpha: 0.5,
  },
  "minimapSlider.background": { token: "color.text.tertiary", alpha: 0.15 },
  "minimapSlider.hoverBackground": {
    token: "color.text.tertiary",
    alpha: 0.25,
  },
  "minimapSlider.activeBackground": {
    token: "color.text.tertiary",
    alpha: 0.35,
  },
  "minimapGutter.addedBackground": "color.status.success.border",
  "minimapGutter.modifiedBackground": "color.status.info.border",
  "minimapGutter.deletedBackground": "color.status.danger.border",
  "editorMinimap.inlineChatInserted": {
    token: "color.status.success.border",
    alpha: 0.4,
  },
  // Editor Groups & Tabs
  "editorGroup.border": "color.border.default",
  "editorGroup.dropBackground": { token: "color.accent.default", alpha: 0.2 },
  "editorGroupHeader.noTabsBackground": "color.surface.default",
  "editorGroupHeader.tabsBackground": "color.surface.subtle",
  "editorGroupHeader.tabsBorder": "color.border.subtle",
  "editorGroupHeader.border": "color.border.subtle",
  "editorGroup.emptyBackground": "color.surface.default",
  "editorGroup.focusedEmptyBorder": "color.focus.ring",
  "editorGroup.dropIntoPromptForeground": "color.text.primary",
  "editorGroup.dropIntoPromptBackground": "color.surface.raised",
  "editorGroup.dropIntoPromptBorder": "color.border.default",
  "tab.activeBackground": "color.surface.default",
  "tab.unfocusedActiveBackground": "color.surface.default",
  "tab.activeForeground": "color.text.primary",
  "tab.border": "color.border.subtle",
  "tab.activeBorder": { token: "color.accent.default", alpha: 0 },
  "tab.selectedBorderTop": "color.accent.default",
  "tab.selectedBackground": "color.surface.default",
  "tab.selectedForeground": "color.text.primary",
  "tab.dragAndDropBorder": "color.focus.ring",
  "tab.unfocusedActiveBorder": { token: "color.accent.default", alpha: 0 },
  "tab.activeBorderTop": "color.accent.default",
  "tab.unfocusedActiveBorderTop": "color.border.default",
  "tab.lastPinnedBorder": "color.border.default",
  "tab.inactiveBackground": "color.surface.subtle",
  "tab.unfocusedInactiveBackground": "color.surface.subtle",
  "tab.inactiveForeground": "color.text.secondary",
  "tab.unfocusedActiveForeground": "color.text.secondary",
  "tab.unfocusedInactiveForeground": "color.text.tertiary",
  "tab.hoverBackground": "color.surface.hover",
  "tab.unfocusedHoverBackground": "color.surface.hover",
  "tab.hoverForeground": "color.text.primary",
  "tab.unfocusedHoverForeground": "color.text.secondary",
  "tab.hoverBorder": { token: "color.accent.default", alpha: 0 },
  "tab.unfocusedHoverBorder": { token: "color.accent.default", alpha: 0 },
  "tab.activeModifiedBorder": "color.accent.default",
  "tab.inactiveModifiedBorder": "color.accent.tint-border",
  "tab.unfocusedActiveModifiedBorder": "color.accent.tint-border",
  "tab.unfocusedInactiveModifiedBorder": "color.accent.tint-border",
  "editorPane.background": "color.surface.default",
  "sideBySideEditor.horizontalBorder": "color.border.default",
  "sideBySideEditor.verticalBorder": "color.border.default",
  // Editor colors
  "editor.background": "color.surface.default",
  "editor.foreground": "color.text.primary",
  "editorLineNumber.foreground": "color.text.tertiary",
  "editorLineNumber.activeForeground": "color.text.primary",
  "editorLineNumber.dimmedForeground": "color.text.disabled",
  "editorCursor.background": "color.surface.default",
  "editorCursor.foreground": "color.accent.default",
  "editorMultiCursor.primary.foreground": "color.accent.default",
  "editorMultiCursor.primary.background": "color.surface.default",
  "editorMultiCursor.secondary.foreground": "color.accent.hover",
  "editorMultiCursor.secondary.background": "color.surface.default",
  "editor.placeholder.foreground": "color.text.tertiary",
  "editor.compositionBorder": "color.text.primary",
  "editor.selectionBackground": {
    token: "color.accent.default",
    alpha: { light: 0.11, dark: 0.22 },
  },
  "editor.selectionForeground": "color.text.primary",
  "editor.inactiveSelectionBackground": {
    token: "color.accent.default",
    alpha: { light: 0.11, dark: 0.16 },
  },
  "editor.selectionHighlightBackground": {
    token: "color.accent.default",
    alpha: { light: 0.11, dark: 0.12 },
  },
  "editor.selectionHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "editor.wordHighlightBackground": {
    token: "color.status.info.border",
    alpha: { light: 0.09, dark: 0.12 },
  },
  "editor.wordHighlightBorder": { token: "color.accent.default", alpha: 0 },
  "editor.wordHighlightStrongBackground": {
    token: "color.status.info.border",
    alpha: { light: 0.09, dark: 0.15 },
  },
  "editor.wordHighlightStrongBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "editor.wordHighlightTextBackground": {
    token: "color.text.tertiary",
    alpha: { light: 0.09, dark: 0.12 },
  },
  "editor.wordHighlightTextBorder": { token: "color.accent.default", alpha: 0 },
  "editor.findMatchBackground": {
    token: "color.status.warning.border",
    alpha: 0.4,
  },
  "editor.findMatchForeground": "color.text.primary",
  "editor.findMatchHighlightForeground": "color.text.primary",
  "editor.findMatchHighlightBackground": {
    token: "color.status.warning.border",
    alpha: 0.2,
  },
  "editor.findRangeHighlightBackground": {
    token: "color.text.tertiary",
    alpha: 0.1,
  },
  "editor.findMatchBorder": "color.status.warning.border",
  "editor.findMatchHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "editor.findRangeHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "search.resultsInfoForeground": "color.text.secondary",
  "searchEditor.findMatchBackground": {
    token: "color.status.warning.border",
    alpha: 0.2,
  },
  "searchEditor.findMatchBorder": { token: "color.accent.default", alpha: 0 },
  "searchEditor.textInputBorder": "input.border",
  "editor.hoverHighlightBackground": {
    token: "color.status.info.border",
    alpha: { light: 0.09, dark: 0.12 },
  },
  "editor.lineHighlightBackground": {
    token: "color.text.tertiary",
    alpha: 0.05,
  },
  "editor.inactiveLineHighlightBackground": {
    token: "color.text.tertiary",
    alpha: 0.03,
  },
  "editor.lineHighlightBorder": { token: "color.accent.default", alpha: 0 },
  "editorUnicodeHighlight.border": "color.status.warning.border",
  "editorUnicodeHighlight.background": {
    token: "color.status.warning.border",
    alpha: 0.12,
  },
  "editorLink.activeForeground": "link.fg",
  "editor.rangeHighlightBackground": {
    token: "color.text.tertiary",
    alpha: { light: 0.09, dark: 0.1 },
  },
  "editor.rangeHighlightBorder": { token: "color.accent.default", alpha: 0 },
  "editor.symbolHighlightBackground": {
    token: "color.status.warning.border",
    alpha: { light: 0.11, dark: 0.12 },
  },
  "editor.symbolHighlightBorder": { token: "color.accent.default", alpha: 0 },
  "editorWhitespace.foreground": { token: "color.text.tertiary", alpha: 0.5 },
  "editorIndentGuide.background": "color.border.subtle",
  "editorIndentGuide.background1": "color.border.subtle",
  "editorIndentGuide.background2": "color.border.subtle",
  "editorIndentGuide.background3": "color.border.subtle",
  "editorIndentGuide.background4": "color.border.subtle",
  "editorIndentGuide.background5": "color.border.subtle",
  "editorIndentGuide.background6": "color.border.subtle",
  "editorIndentGuide.activeBackground": "color.border.default",
  "editorIndentGuide.activeBackground1": "color.border.default",
  "editorIndentGuide.activeBackground2": "color.border.default",
  "editorIndentGuide.activeBackground3": "color.border.default",
  "editorIndentGuide.activeBackground4": "color.border.default",
  "editorIndentGuide.activeBackground5": "color.border.default",
  "editorIndentGuide.activeBackground6": "color.border.default",
  "editorInlayHint.background": { token: "color.text.tertiary", alpha: 0.1 },
  "editorInlayHint.foreground": "color.text.tertiary",
  "editorInlayHint.typeForeground": "color.text.tertiary",
  "editorInlayHint.typeBackground": {
    token: "color.text.tertiary",
    alpha: 0.1,
  },
  "editorInlayHint.parameterForeground": "color.text.tertiary",
  "editorInlayHint.parameterBackground": {
    token: "color.text.tertiary",
    alpha: 0.1,
  },
  "editorRuler.foreground": "color.border.subtle",
  "editor.linkedEditingBackground": {
    token: "color.accent.default",
    alpha: { light: 0.07, dark: 0.12 },
  },
  "editorCodeLens.foreground": "color.text.tertiary",
  "editorLightBulb.foreground": "color.status.warning.border",
  "editorLightBulbAutoFix.foreground": "color.status.info.border",
  "editorLightBulbAi.foreground": "color.accent.default",
  "editorBracketMatch.background": {
    token: "color.accent.default",
    alpha: { light: 0.07, dark: 0.12 },
  },
  "editorBracketMatch.border": { token: "color.accent.default", alpha: 0.6 },
  "editorBracketMatch.foreground": "color.text.primary",
  "editorBracketHighlight.foreground1": "color.accent.text",
  "editorBracketHighlight.foreground2": "color.status.info.text",
  "editorBracketHighlight.foreground3": "color.status.success.text",
  "editorBracketHighlight.foreground4": "color.status.warning.text",
  "editorBracketHighlight.foreground5": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "editorBracketHighlight.foreground6": "color.text.secondary",
  "editorBracketHighlight.unexpectedBracket.foreground":
    "color.status.danger.text",
  "editorBracketPairGuide.activeBackground1": {
    token: "color.accent.text",
    alpha: 0.7,
  },
  "editorBracketPairGuide.activeBackground2": {
    token: "color.status.info.text",
    alpha: 0.7,
  },
  "editorBracketPairGuide.activeBackground3": {
    token: "color.status.success.text",
    alpha: 0.7,
  },
  "editorBracketPairGuide.activeBackground4": {
    token: "color.status.warning.text",
    alpha: 0.7,
  },
  "editorBracketPairGuide.activeBackground5": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
    alpha: 0.7,
  },
  "editorBracketPairGuide.activeBackground6": {
    token: "color.text.secondary",
    alpha: 0.7,
  },
  "editorBracketPairGuide.background1": {
    token: "color.accent.text",
    alpha: 0.3,
  },
  "editorBracketPairGuide.background2": {
    token: "color.status.info.text",
    alpha: 0.3,
  },
  "editorBracketPairGuide.background3": {
    token: "color.status.success.text",
    alpha: 0.3,
  },
  "editorBracketPairGuide.background4": {
    token: "color.status.warning.text",
    alpha: 0.3,
  },
  "editorBracketPairGuide.background5": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
    alpha: 0.3,
  },
  "editorBracketPairGuide.background6": {
    token: "color.text.secondary",
    alpha: 0.3,
  },
  "editor.foldBackground": { token: "color.text.tertiary", alpha: 0.1 },
  "editor.foldPlaceholderForeground": "color.text.tertiary",
  "editorOverviewRuler.background": "color.surface.default",
  "editorOverviewRuler.border": "color.border.subtle",
  "editorOverviewRuler.findMatchForeground": {
    token: "color.status.warning.border",
    alpha: 0.7,
  },
  "editorOverviewRuler.rangeHighlightForeground": {
    token: "color.text.tertiary",
    alpha: 0.4,
  },
  "editorOverviewRuler.selectionHighlightForeground": {
    token: "color.accent.default",
    alpha: 0.5,
  },
  "editorOverviewRuler.wordHighlightForeground": {
    token: "color.status.info.border",
    alpha: 0.5,
  },
  "editorOverviewRuler.wordHighlightStrongForeground": {
    token: "color.status.info.border",
    alpha: 0.7,
  },
  "editorOverviewRuler.wordHighlightTextForeground": {
    token: "color.text.tertiary",
    alpha: 0.5,
  },
  "editorOverviewRuler.modifiedForeground": "color.status.info.border",
  "editorOverviewRuler.addedForeground": "color.status.success.border",
  "editorOverviewRuler.deletedForeground": "color.status.danger.border",
  "editorOverviewRuler.errorForeground": "color.status.danger.border",
  "editorOverviewRuler.warningForeground": "color.status.warning.border",
  "editorOverviewRuler.infoForeground": "color.status.info.border",
  "editorOverviewRuler.bracketMatchForeground": {
    token: "color.text.tertiary",
    alpha: 0.6,
  },
  "editorOverviewRuler.inlineChatInserted": {
    token: "color.status.success.border",
    alpha: 0.6,
  },
  "editorOverviewRuler.inlineChatRemoved": {
    token: "color.status.danger.border",
    alpha: 0.6,
  },
  "editorOverviewRuler.commentDraftForeground": "color.text.tertiary",
  "editorError.foreground": "color.status.danger.border",
  "editorError.border": { token: "color.accent.default", alpha: 0 },
  "editorError.background": { token: "color.accent.default", alpha: 0 },
  "editorWarning.foreground": "color.status.warning.border",
  "editorWarning.border": { token: "color.accent.default", alpha: 0 },
  "editorWarning.background": { token: "color.accent.default", alpha: 0 },
  "editorInfo.foreground": "color.status.info.border",
  "editorInfo.border": { token: "color.accent.default", alpha: 0 },
  "editorInfo.background": { token: "color.accent.default", alpha: 0 },
  "editorHint.foreground": "color.text.tertiary",
  "editorHint.border": { token: "color.accent.default", alpha: 0 },
  "problemsErrorIcon.foreground": "color.status.danger.border",
  "problemsWarningIcon.foreground": "color.status.warning.border",
  "problemsInfoIcon.foreground": "color.status.info.border",
  "editorUnnecessaryCode.border": { token: "color.accent.default", alpha: 0 },
  "editorUnnecessaryCode.opacity": { token: "color.text.primary", alpha: 0.67 },
  "editorGutter.background": "color.surface.default",
  "editorGutter.modifiedBackground": "color.status.info.border",
  "editorGutter.modifiedSecondaryBackground": {
    token: "color.status.info.border",
    alpha: 0.5,
  },
  "editorGutter.addedBackground": "color.status.success.border",
  "editorGutter.addedSecondaryBackground": {
    token: "color.status.success.border",
    alpha: 0.5,
  },
  "editorGutter.deletedBackground": "color.status.danger.border",
  "editorGutter.deletedSecondaryBackground": {
    token: "color.status.danger.border",
    alpha: 0.5,
  },
  "editorGutter.commentRangeForeground": "color.surface.sunken",
  "editorGutter.commentGlyphForeground": "color.text.secondary",
  "editorGutter.commentUnresolvedGlyphForeground": "color.text.secondary",
  "editorGutter.foldingControlForeground": "color.text.tertiary",
  "editorGutter.itemGlyphForeground": "color.text.secondary",
  "editorGutter.itemBackground": "color.surface.sunken",
  "editorGutter.commentDraftGlyphForeground": "color.text.tertiary",
  "editorCommentsWidget.resolvedBorder": "color.border.default",
  "editorCommentsWidget.unresolvedBorder": "color.accent.default",
  "editorCommentsWidget.rangeBackground": {
    token: "color.accent.default",
    alpha: 0.1,
  },
  "editorCommentsWidget.rangeActiveBackground": {
    token: "color.accent.default",
    alpha: { light: 0.11, dark: 0.2 },
  },
  "editorCommentsWidget.replyInputBackground": "input.bg",
  "inlineEdit.gutterIndicator.primaryBorder": "color.accent.default",
  "inlineEdit.gutterIndicator.primaryForeground": "color.text.on-accent",
  "inlineEdit.gutterIndicator.primaryBackground": "color.accent.default",
  "inlineEdit.gutterIndicator.secondaryBorder": "color.border.default",
  "inlineEdit.gutterIndicator.secondaryForeground": "color.text.primary",
  "inlineEdit.gutterIndicator.secondaryBackground": "color.surface.sunken",
  "inlineEdit.gutterIndicator.successfulBorder": "color.status.success.text",
  "inlineEdit.gutterIndicator.successfulForeground": "color.text.on-accent",
  "inlineEdit.gutterIndicator.successfulBackground":
    "color.status.success.text",
  "inlineEdit.gutterIndicator.background": {
    token: "color.text.tertiary",
    alpha: 0.1,
  },
  "inlineEdit.originalBackground": {
    token: "color.status.danger.border",
    alpha: 0.1,
  },
  "inlineEdit.modifiedBackground": {
    token: "color.status.success.border",
    alpha: 0.1,
  },
  "inlineEdit.originalChangedLineBackground": {
    token: "color.status.danger.border",
    alpha: 0.1,
  },
  "inlineEdit.originalChangedTextBackground": {
    token: "color.status.danger.border",
    alpha: { light: 0.11, dark: 0.2 },
  },
  "inlineEdit.modifiedChangedLineBackground": {
    token: "color.status.success.border",
    alpha: 0.1,
  },
  "inlineEdit.modifiedChangedTextBackground": {
    token: "color.status.success.border",
    alpha: { light: 0.16, dark: 0.17 },
  },
  "inlineEdit.originalBorder": "color.status.danger.border",
  "inlineEdit.modifiedBorder": "color.status.success.border",
  "inlineEdit.tabWillAcceptModifiedBorder": "color.status.success.border",
  "inlineEdit.tabWillAcceptOriginalBorder": "color.status.danger.border",
  // Diff editor colors
  "diffEditor.insertedTextBackground": {
    token: "color.status.success.border",
    alpha: 0.09,
  },
  "diffEditor.insertedTextBorder": { token: "color.accent.default", alpha: 0 },
  "diffEditor.removedTextBackground": {
    token: "color.status.danger.border",
    alpha: { light: 0.06, dark: 0.17 },
  },
  "diffEditor.removedTextBorder": { token: "color.accent.default", alpha: 0 },
  "diffEditor.border": "color.border.default",
  "diffEditor.diagonalFill": { token: "color.text.tertiary", alpha: 0.2 },
  "diffEditor.insertedLineBackground": {
    token: "color.status.success.border",
    alpha: 0.08,
  },
  "diffEditor.removedLineBackground": {
    token: "color.status.danger.border",
    alpha: { light: 0.05, dark: 0.1 },
  },
  // Transparent on purpose (tracker: M3L-331): the line-number gutter beside a
  // changed line stays untinted. VS Code paints the gutter and the inline diff's
  // deleted-line margin zone with these keys, and an unset key falls back to
  // the tinted diffEditor.*LineBackground, so alpha 0 is the only way to clear it.
  "diffEditorGutter.insertedLineBackground": {
    token: "color.status.success.border",
    alpha: 0,
  },
  "diffEditorGutter.removedLineBackground": {
    token: "color.status.danger.border",
    alpha: 0,
  },
  "diffEditorOverview.insertedForeground": "color.status.success.border",
  "diffEditorOverview.removedForeground": "color.status.danger.border",
  "diffEditor.unchangedRegionBackground": "color.surface.subtle",
  "diffEditor.unchangedRegionForeground": "color.text.secondary",
  "diffEditor.unchangedRegionShadow": "color.overlay.scrim",
  "diffEditor.unchangedCodeBackground": {
    token: "color.text.tertiary",
    alpha: 0.1,
  },
  "diffEditor.move.border": { token: "color.text.tertiary", alpha: 0.6 },
  "diffEditor.moveActive.border": "color.status.warning.border",
  "multiDiffEditor.headerBackground": "color.surface.subtle",
  "multiDiffEditor.background": "color.surface.default",
  "multiDiffEditor.border": "color.border.default",
  // Chat colors
  "chat.requestBorder": "color.border.subtle",
  "chat.requestBackground": "color.surface.subtle",
  "chat.slashCommandBackground": "color.accent.tint",
  "chat.slashCommandForeground": "color.accent.text",
  "chat.avatarBackground": "color.surface.sunken",
  "chat.avatarForeground": "color.text.primary",
  "chat.editedFileForeground": "color.status.info.text",
  "chat.linesAddedForeground": "color.status.success.text",
  "chat.linesRemovedForeground": "color.status.danger.text",
  "chat.requestCodeBorder": "color.accent.tint-border",
  "chat.requestBubbleBackground": "color.surface.sunken",
  "chat.requestBubbleHoverBackground": "color.surface.hover",
  "chat.checkpointSeparator": "color.border.default",
  "chat.thinkingShimmer": "color.text.tertiary",
  "chatManagement.sashBorder": "color.border.default",
  // Agent sessions colors
  "agents.background": "color.surface.subtle",
  "agentsPanel.background": "color.surface.subtle",
  "agentsPanel.foreground": "color.text.primary",
  "agentsPanel.border": "color.border.default",
  "agentsCard.border": "color.border.default",
  "agentsBottomPanel.border": "color.border.default",
  "agentsGradient.tintColor": "color.accent.default",
  "agentFeedbackEditorWidget.background": "color.surface.raised",
  "agentFeedbackEditorWidget.border": "color.border.default",
  "agentFeedbackInputWidget.border": "input.border",
  "agentsUpdateButton.downloadingBackground": {
    token: "color.accent.default",
    alpha: 0.5,
  },
  "agentsUpdateButton.downloadedBackground": "button.primary.bg",
  "agentsChatInput.background": "input.bg",
  "agentsChatInput.foreground": "input.fg",
  "agentsChatInput.border": "input.border",
  "agentsChatInput.focusBorder": "input.border-focus",
  "agentsChatInput.placeholderForeground": "input.placeholder",
  "agentsNewSessionButton.background": "button.secondary.bg",
  "agentsNewSessionButton.foreground": "button.secondary.fg",
  "agentsNewSessionButton.border": "button.secondary.border",
  "agentsNewSessionButton.hoverBackground": "button.secondary.bg-hover",
  "agentsBadge.background": "badge.neutral.bg",
  "agentsBadge.foreground": "badge.neutral.fg",
  "agentsUnreadBadge.background": "color.accent.default",
  "agentsUnreadBadge.foreground": "color.text.on-accent",
  "activeSessionView.background": "color.surface.default",
  "inactiveSessionView.background": "color.surface.subtle",
  "activeSessionView.foreground": "color.text.primary",
  "inactiveSessionView.foreground": "color.text.secondary",
  "agentsMobileDiff.addedForeground": "color.status.success.text",
  "agentsMobileDiff.modifiedForeground": "color.status.info.text",
  "agentsMobileDiff.deletedForeground": "color.status.danger.text",
  // Inline Chat colors
  "inlineChat.background": "color.surface.raised",
  "inlineChat.foreground": "color.text.primary",
  "inlineChat.border": "color.border.default",
  "inlineChat.shadow": "color.overlay.scrim",
  "inlineChatInput.border": "input.border",
  "inlineChatInput.focusBorder": "input.border-focus",
  "inlineChatInput.placeholderForeground": "input.placeholder",
  "inlineChatInput.background": "input.bg",
  "inlineChatDiff.inserted": {
    token: "color.status.success.border",
    alpha: { light: 0.16, dark: 0.17 },
  },
  "inlineChatDiff.removed": {
    token: "color.status.danger.border",
    alpha: { light: 0.11, dark: 0.2 },
  },
  // Panel Chat colors
  "interactive.activeCodeBorder": "color.accent.default",
  "interactive.inactiveCodeBorder": "color.border.default",
  // Editor widget colors
  "editorWidget.foreground": "color.text.primary",
  "editorWidget.background": "color.surface.raised",
  "editorWidget.border": "color.border.default",
  "editorWidget.resizeBorder": "color.focus.ring",
  "editorSuggestWidget.background": "color.surface.raised",
  "editorSuggestWidget.border": "color.border.default",
  "editorSuggestWidget.foreground": "color.text.primary",
  "editorSuggestWidget.focusHighlightForeground": "color.accent.text",
  "editorSuggestWidget.highlightForeground": "color.accent.text",
  "editorSuggestWidget.selectedBackground": "color.surface.selected",
  "editorSuggestWidget.selectedForeground": "color.text.primary",
  "editorSuggestWidget.selectedIconForeground": "color.accent.text",
  "editorSuggestWidgetStatus.foreground": "color.text.secondary",
  "editorHoverWidget.foreground": "color.text.primary",
  "editorHoverWidget.background": "color.surface.raised",
  "editorHoverWidget.border": "color.border.default",
  "editorHoverWidget.highlightForeground": "color.accent.text",
  "editorHoverWidget.statusBarBackground": "color.surface.subtle",
  "editorGhostText.border": { token: "color.accent.default", alpha: 0 },
  "editorGhostText.background": { token: "color.accent.default", alpha: 0 },
  "editorGhostText.foreground": "color.text.tertiary",
  "editorStickyScroll.background": "color.surface.default",
  "editorStickyScroll.border": "color.border.subtle",
  "editorStickyScroll.shadow": "color.overlay.scrim",
  "editorStickyScrollGutter.background": "color.surface.default",
  "editorStickyScrollHover.background": "color.surface.hover",
  "debugExceptionWidget.background": "color.status.danger.surface",
  "debugExceptionWidget.border": "color.status.danger.border",
  "editorMarkerNavigation.background": "color.surface.raised",
  "editorMarkerNavigationError.background": "color.status.danger.border",
  "editorMarkerNavigationWarning.background": "color.status.warning.border",
  "editorMarkerNavigationInfo.background": "color.status.info.border",
  "editorMarkerNavigationError.headerBackground": "color.status.danger.surface",
  "editorMarkerNavigationWarning.headerBackground":
    "color.status.warning.surface",
  "editorMarkerNavigationInfo.headerBackground": "color.status.info.surface",
  // Peek view colors
  "peekView.border": "color.accent.default",
  "peekViewEditor.background": "color.surface.subtle",
  "peekViewEditorGutter.background": "color.surface.subtle",
  "peekViewEditor.matchHighlightBackground": {
    token: "color.status.warning.border",
    alpha: { light: 0.16, dark: 0.15 },
  },
  "peekViewEditor.matchHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "peekViewResult.background": "color.surface.raised",
  "peekViewResult.fileForeground": "color.text.primary",
  "peekViewResult.lineForeground": "color.text.secondary",
  "peekViewResult.matchHighlightBackground": {
    token: "color.status.warning.border",
    alpha: 0.2,
  },
  "peekViewResult.selectionBackground": "color.surface.selected",
  "peekViewResult.selectionForeground": "color.text.primary",
  "peekViewTitle.background": "color.surface.sunken",
  "peekViewTitleDescription.foreground": "color.text.secondary",
  "peekViewTitleLabel.foreground": "color.text.primary",
  "peekViewEditorStickyScroll.background": "color.surface.subtle",
  "peekViewEditorStickyScrollGutter.background": "color.surface.subtle",
  // Merge conflicts colors
  "merge.currentHeaderBackground": {
    token: "color.status.success.border",
    alpha: { light: 0.16, dark: 0.17 },
  },
  "merge.currentContentBackground": {
    token: "color.status.success.border",
    alpha: 0.1,
  },
  "merge.incomingHeaderBackground": {
    token: "color.status.info.border",
    alpha: { light: 0.13, dark: 0.2 },
  },
  "merge.incomingContentBackground": {
    token: "color.status.info.border",
    alpha: 0.1,
  },
  "merge.border": "color.border.default",
  "merge.commonContentBackground": { token: "color.text.tertiary", alpha: 0.1 },
  "merge.commonHeaderBackground": {
    token: "color.text.tertiary",
    alpha: { light: 0.14, dark: 0.2 },
  },
  "editorOverviewRuler.currentContentForeground": "color.status.success.border",
  "editorOverviewRuler.incomingContentForeground": "color.status.info.border",
  "editorOverviewRuler.commonContentForeground": "color.text.tertiary",
  "editorOverviewRuler.commentForeground": "color.text.tertiary",
  "editorOverviewRuler.commentUnresolvedForeground": "color.accent.default",
  "mergeEditor.change.background": {
    token: "color.status.info.border",
    alpha: 0.1,
  },
  "mergeEditor.change.word.background": {
    token: "color.status.info.border",
    alpha: { light: 0.13, dark: 0.2 },
  },
  "mergeEditor.conflict.unhandledUnfocused.border": {
    token: "color.status.warning.border",
    alpha: 0.6,
  },
  "mergeEditor.conflict.unhandledFocused.border": "color.status.warning.border",
  "mergeEditor.conflict.handledUnfocused.border": {
    token: "color.status.success.border",
    alpha: 0.6,
  },
  "mergeEditor.conflict.handledFocused.border": "color.status.success.border",
  "mergeEditor.conflict.handled.minimapOverViewRuler":
    "color.status.success.border",
  "mergeEditor.conflict.unhandled.minimapOverViewRuler":
    "color.status.warning.border",
  "mergeEditor.conflictingLines.background": {
    token: "color.status.warning.border",
    alpha: 0.1,
  },
  "mergeEditor.changeBase.background": {
    token: "color.status.danger.border",
    alpha: 0.1,
  },
  "mergeEditor.changeBase.word.background": {
    token: "color.status.danger.border",
    alpha: { light: 0.11, dark: 0.2 },
  },
  "mergeEditor.conflict.input1.background": {
    token: "color.status.success.border",
    alpha: 0.1,
  },
  "mergeEditor.conflict.input2.background": {
    token: "color.status.info.border",
    alpha: 0.1,
  },
  // Panel colors
  "panel.background": "color.surface.subtle",
  "panel.border": "color.border.default",
  "panel.dropBorder": "color.focus.ring",
  "panelTitle.activeBorder": "color.accent.default",
  "panelTitle.activeForeground": "color.text.primary",
  "panelTitle.inactiveForeground": "color.text.tertiary",
  "panelTitle.border": { token: "color.accent.default", alpha: 0 },
  "panelTitleBadge.background": "color.accent.default",
  "panelTitleBadge.foreground": "color.text.on-accent",
  "panelInput.border": "input.border",
  "panelSection.border": "color.border.default",
  "panelSection.dropBackground": { token: "color.accent.default", alpha: 0.2 },
  "panelSectionHeader.background": "color.surface.subtle",
  "panelSectionHeader.foreground": "color.text.primary",
  "panelStickyScroll.background": "color.surface.subtle",
  "panelStickyScroll.border": "color.border.subtle",
  "panelStickyScroll.shadow": "color.overlay.scrim",
  "panelSectionHeader.border": "color.border.subtle",
  "outputView.background": "color.surface.subtle",
  "outputViewStickyScroll.background": "color.surface.subtle",
  // Status Bar colors
  "statusBar.background": "color.surface.sunken",
  "statusBar.foreground": "color.text.primary",
  "statusBar.border": "color.border.default",
  "statusBar.debuggingBackground": "color.status.warning.surface",
  "statusBar.debuggingForeground": "color.status.warning.text",
  "statusBar.debuggingBorder": "color.status.warning.border",
  "statusBar.noFolderForeground": "color.text.primary",
  "statusBar.noFolderBackground": "color.surface.sunken",
  "statusBar.noFolderBorder": "color.border.default",
  "statusBarItem.activeBackground": "color.surface.selected",
  "statusBarItem.hoverForeground": "color.text.primary",
  "statusBarItem.hoverBackground": "color.surface.hover",
  "statusBarItem.prominentForeground": "color.text.on-accent",
  "statusBarItem.prominentBackground": "color.accent.default",
  "statusBarItem.prominentHoverForeground": "color.text.on-accent",
  "statusBarItem.prominentHoverBackground": "color.accent.hover",
  "statusBarItem.remoteBackground": "color.accent.default",
  "statusBarItem.remoteForeground": "color.text.on-accent",
  "statusBarItem.remoteHoverBackground": "color.accent.hover",
  "statusBarItem.remoteHoverForeground": "color.text.on-accent",
  "statusBarItem.errorBackground": "color.status.danger.surface",
  "statusBarItem.errorForeground": "color.status.danger.text",
  "statusBarItem.errorHoverBackground": "color.status.danger.surface",
  "statusBarItem.errorHoverForeground": "color.text.primary",
  "statusBarItem.warningBackground": "color.status.warning.surface",
  "statusBarItem.warningForeground": "color.status.warning.text",
  "statusBarItem.warningHoverBackground": "color.status.warning.surface",
  "statusBarItem.warningHoverForeground": "color.text.primary",
  "statusBarItem.compactHoverBackground": "color.surface.hover",
  "statusBarItem.focusBorder": "color.focus.ring",
  "statusBar.focusBorder": "color.focus.ring",
  "statusBarItem.offlineBackground": "color.status.info.surface",
  "statusBarItem.offlineForeground": "color.status.info.text",
  "statusBarItem.offlineHoverForeground": "color.text.primary",
  "statusBarItem.offlineHoverBackground": "color.status.info.surface",
  // Title Bar colors
  "titleBar.activeBackground": "color.surface.sunken",
  "titleBar.activeForeground": "color.text.primary",
  "titleBar.inactiveBackground": "color.surface.sunken",
  "titleBar.inactiveForeground": "color.text.tertiary",
  "titleBar.border": "color.border.default",
  // Menu Bar colors
  "menubar.selectionForeground": "color.text.primary",
  "menubar.selectionBackground": "color.surface.hover",
  "menubar.selectionBorder": { token: "color.accent.default", alpha: 0 },
  "menu.foreground": "color.text.primary",
  "menu.background": "color.surface.raised",
  "menu.selectionForeground": "color.text.primary",
  "menu.selectionBackground": "color.surface.selected",
  "menu.selectionBorder": { token: "color.accent.default", alpha: 0 },
  "menu.separatorBackground": "color.border.default",
  "menu.border": "color.border.default",
  // Command Center colors
  "commandCenter.foreground": "color.text.secondary",
  "commandCenter.activeForeground": "color.text.primary",
  "commandCenter.background": "color.surface.subtle",
  "commandCenter.activeBackground": "color.surface.hover",
  "commandCenter.border": "color.border.default",
  "commandCenter.inactiveForeground": "color.text.tertiary",
  "commandCenter.inactiveBorder": "color.border.subtle",
  "commandCenter.activeBorder": "color.border.control",
  "commandCenter.debuggingBackground": "color.status.warning.surface",
  // Notification colors
  "notificationCenter.border": "color.border.default",
  "notificationCenterHeader.foreground": "color.text.primary",
  "notificationCenterHeader.background": "color.surface.sunken",
  "notificationToast.border": "color.border.default",
  "notifications.foreground": "color.text.primary",
  "notifications.background": "color.surface.raised",
  "notifications.border": "color.border.subtle",
  "notificationLink.foreground": "link.fg",
  "notificationsErrorIcon.foreground": "color.status.danger.border",
  "notificationsWarningIcon.foreground": "color.status.warning.border",
  "notificationsInfoIcon.foreground": "color.status.info.border",
  // Banner colors
  "banner.background": "color.status.info.surface",
  "banner.foreground": "color.status.info.text",
  "banner.iconForeground": "color.status.info.border",
  // Extensions colors
  "extensionButton.prominentForeground": "button.primary.fg",
  "extensionButton.prominentBackground": "button.primary.bg",
  "extensionButton.prominentHoverBackground": "button.primary.bg-hover",
  "extensionButton.background": "button.primary.bg",
  "extensionButton.foreground": "button.primary.fg",
  "extensionButton.hoverBackground": "button.primary.bg-hover",
  "extensionButton.separator": { token: "color.text.on-accent", alpha: 0.4 },
  "extensionButton.border": { token: "color.accent.default", alpha: 0 },
  "extensionBadge.remoteBackground": "color.accent.default",
  "extensionBadge.remoteForeground": "color.text.on-accent",
  "extensionIcon.starForeground": "color.status.warning.border",
  "extensionIcon.verifiedForeground": "color.status.info.border",
  "extensionIcon.preReleaseForeground": "color.accent.default",
  "extensionIcon.sponsorForeground": "color.accent.default",
  "extensionIcon.privateForeground": "color.text.tertiary",
  "mcpIcon.starForeground": "color.status.warning.border",
  // Quick picker colors
  "pickerGroup.border": "color.border.default",
  "pickerGroup.foreground": "color.accent.text",
  "quickInput.background": "color.surface.raised",
  "quickInput.foreground": "color.text.primary",
  "quickInputList.focusBackground": "color.surface.selected",
  "quickInputList.focusForeground": "color.text.primary",
  "quickInputList.focusIconForeground": "color.accent.text",
  "quickInputTitle.background": "color.surface.sunken",
  // Keybinding label colors
  "keybindingLabel.background": "color.surface.sunken",
  "keybindingLabel.foreground": "color.text.primary",
  "keybindingLabel.border": "color.border.default",
  "keybindingLabel.bottomBorder": "color.border.control",
  // Keyboard shortcut table colors
  "keybindingTable.headerBackground": "color.surface.subtle",
  "keybindingTable.rowsBackground": {
    token: "color.text.primary",
    alpha: 0.04,
  },
  // Integrated Terminal colors
  "terminal.background": "color.surface.default",
  "terminal.border": "color.border.default",
  "terminal.foreground": "color.text.primary",
  "terminal.ansiBlack": {
    token: { light: "color.text.primary", dark: "color.neutral.800" },
  },
  "terminal.ansiBlue": "color.status.info.text",
  "terminal.ansiBrightBlack": "color.text.tertiary",
  "terminal.ansiBrightBlue": {
    token: {
      light: "color.blue.800",
      dark: { mix: ["color.blue.300", "color.blue.100"] },
    },
  },
  "terminal.ansiBrightCyan": {
    token: {
      light: { mix: ["color.blue.800", "color.green.800"] },
      dark: {
        mix: [
          { mix: ["color.blue.300", "color.blue.100"] },
          { mix: ["color.green.300", "color.green.100"] },
        ],
      },
    },
  },
  "terminal.ansiBrightGreen": {
    token: {
      light: "color.green.800",
      dark: { mix: ["color.green.300", "color.green.100"] },
    },
  },
  "terminal.ansiBrightMagenta": {
    token: { light: "color.wine.800", dark: "color.wine.300" },
  },
  "terminal.ansiBrightRed": {
    token: {
      light: "color.red.800",
      dark: { mix: ["color.red.300", "color.red.100"] },
    },
  },
  "terminal.ansiBrightWhite": {
    token: { light: "color.surface.sunken", dark: "color.text.primary" },
  },
  "terminal.ansiBrightYellow": {
    token: {
      light: "color.amber.800",
      dark: { mix: ["color.amber.300", "color.amber.100"] },
    },
  },
  "terminal.ansiCyan": {
    token: {
      light: { mix: ["color.blue.700", "color.green.700"] },
      dark: { mix: ["color.blue.300", "color.green.300"] },
    },
  },
  "terminal.ansiGreen": "color.status.success.text",
  "terminal.ansiMagenta": "color.accent.text",
  "terminal.ansiRed": "color.status.danger.text",
  "terminal.ansiWhite": {
    token: { light: "color.neutral.300", dark: "color.text.secondary" },
  },
  "terminal.ansiYellow": "color.status.warning.text",
  "terminal.selectionBackground": {
    token: "color.accent.default",
    alpha: 0.28,
  },
  "terminal.selectionForeground": "color.text.primary",
  "terminal.inactiveSelectionBackground": {
    token: "color.accent.default",
    alpha: 0.16,
  },
  "terminal.findMatchBackground": {
    token: "color.status.warning.border",
    alpha: 0.4,
  },
  "terminal.findMatchBorder": "color.status.warning.border",
  "terminal.findMatchHighlightBackground": {
    token: "color.status.warning.border",
    alpha: 0.2,
  },
  "terminal.findMatchHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "terminal.hoverHighlightBackground": {
    token: "color.status.info.border",
    alpha: 0.12,
  },
  "terminalCursor.background": "color.surface.default",
  "terminalCursor.foreground": "color.accent.default",
  "terminal.dropBackground": { token: "color.accent.default", alpha: 0.2 },
  "terminal.tab.activeBorder": "color.accent.default",
  "terminalCommandDecoration.defaultBackground": "color.text.tertiary",
  "terminalCommandDecoration.successBackground": "color.status.success.border",
  "terminalCommandDecoration.errorBackground": "color.status.danger.border",
  "terminalOverviewRuler.cursorForeground": {
    token: "color.accent.default",
    alpha: 0.6,
  },
  "terminalOverviewRuler.findMatchForeground": {
    token: "color.status.warning.border",
    alpha: 0.7,
  },
  "terminalStickyScroll.background": "color.surface.default",
  "terminalStickyScroll.border": "color.border.subtle",
  "terminalStickyScrollHover.background": "color.surface.hover",
  "terminal.initialHintForeground": "color.text.tertiary",
  "terminalOverviewRuler.border": "color.border.subtle",
  "terminalCommandGuide.foreground": "color.border.default",
  "terminalSymbolIcon.aliasForeground": "color.accent.text",
  "terminalSymbolIcon.branchForeground": "color.status.info.text",
  "terminalSymbolIcon.commitForeground": "color.status.warning.text",
  "terminalSymbolIcon.flagForeground": "color.accent.text",
  "terminalSymbolIcon.optionForeground": "color.status.info.text",
  "terminalSymbolIcon.optionValueForeground": "color.status.success.text",
  "terminalSymbolIcon.methodForeground": "color.status.info.text",
  "terminalSymbolIcon.argumentForeground": "color.text.secondary",
  "terminalSymbolIcon.inlineSuggestionForeground": "color.text.tertiary",
  "terminalSymbolIcon.fileForeground": "color.text.secondary",
  "terminalSymbolIcon.folderForeground": "color.text.secondary",
  "terminalSymbolIcon.pullRequestDoneForeground": "color.accent.text",
  "terminalSymbolIcon.pullRequestForeground": "color.status.success.text",
  "terminalSymbolIcon.remoteForeground": "color.status.info.text",
  "terminalSymbolIcon.stashForeground": "color.text.secondary",
  "terminalSymbolIcon.symbolText": "color.text.primary",
  "terminalSymbolIcon.symbolicLinkFileForeground": "color.text.secondary",
  "terminalSymbolIcon.symbolicLinkFolderForeground": "color.text.secondary",
  "terminalSymbolIcon.tagForeground": "color.status.warning.text",
  // Debug colors
  "debugToolBar.background": "color.surface.raised",
  "debugToolBar.border": "color.border.default",
  "editor.stackFrameHighlightBackground": {
    token: "color.status.warning.border",
    alpha: { light: 0.11, dark: 0.12 },
  },
  "editor.focusedStackFrameHighlightBackground": {
    token: "color.status.success.border",
    alpha: { light: 0.11, dark: 0.13 },
  },
  "editor.inlineValuesForeground": "color.text.tertiary",
  "editor.inlineValuesBackground": {
    token: "color.status.warning.border",
    alpha: 0.1,
  },
  "debugView.exceptionLabelForeground": "color.status.danger.text",
  "debugView.exceptionLabelBackground": "color.status.danger.surface",
  "debugView.stateLabelForeground": "color.text.primary",
  "debugView.stateLabelBackground": "color.surface.sunken",
  "debugView.valueChangedHighlight": "color.status.info.border",
  "debugTokenExpression.name": "color.accent.text",
  "debugTokenExpression.value": "color.text.primary",
  "debugTokenExpression.string": "color.status.success.text",
  "debugTokenExpression.boolean": "color.status.warning.text",
  "debugTokenExpression.number": "color.status.warning.text",
  "debugTokenExpression.error": "color.status.danger.text",
  "debugTokenExpression.type": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  // Testing colors
  "testing.runAction": "color.status.success.border",
  "testing.iconErrored": "color.status.danger.border",
  "testing.iconFailed": "color.status.danger.border",
  "testing.iconPassed": "color.status.success.border",
  "testing.iconQueued": "color.status.warning.border",
  "testing.iconUnset": "color.text.tertiary",
  "testing.iconSkipped": "color.text.tertiary",
  "testing.iconErrored.retired": {
    token: "color.status.danger.border",
    alpha: 0.6,
  },
  "testing.iconFailed.retired": {
    token: "color.status.danger.border",
    alpha: 0.6,
  },
  "testing.iconPassed.retired": {
    token: "color.status.success.border",
    alpha: 0.6,
  },
  "testing.iconQueued.retired": {
    token: "color.status.warning.border",
    alpha: 0.6,
  },
  "testing.iconUnset.retired": { token: "color.text.tertiary", alpha: 0.6 },
  "testing.iconSkipped.retired": { token: "color.text.tertiary", alpha: 0.6 },
  "testing.peekBorder": "color.status.danger.border",
  "testing.peekHeaderBackground": "color.status.danger.surface",
  "testing.message.error.lineBackground": {
    token: "color.status.danger.border",
    alpha: 0.1,
  },
  "testing.message.info.decorationForeground": "color.text.tertiary",
  "testing.message.info.lineBackground": {
    token: "color.status.info.border",
    alpha: 0.1,
  },
  "testing.messagePeekBorder": "color.status.info.border",
  "testing.messagePeekHeaderBackground": "color.status.info.surface",
  "testing.coveredBackground": {
    token: "color.status.success.border",
    alpha: 0.1,
  },
  "testing.coveredBorder": { token: "color.status.success.border", alpha: 0.5 },
  "testing.coveredGutterBackground": {
    token: "color.status.success.border",
    alpha: 0.6,
  },
  "testing.uncoveredBranchBackground": {
    token: "color.status.danger.border",
    alpha: { light: 0.11, dark: 0.2 },
  },
  "testing.uncoveredBackground": {
    token: "color.status.danger.border",
    alpha: 0.1,
  },
  "testing.uncoveredBorder": {
    token: "color.status.danger.border",
    alpha: 0.5,
  },
  "testing.uncoveredGutterBackground": {
    token: "color.status.danger.border",
    alpha: 0.6,
  },
  "testing.coverCountBadgeBackground": "badge.neutral.bg",
  "testing.coverCountBadgeForeground": "badge.neutral.fg",
  "testing.message.error.badgeBackground": "color.status.danger.surface",
  "testing.message.error.badgeBorder": "color.status.danger.border",
  "testing.message.error.badgeForeground": "color.status.danger.text",
  // Welcome page colors
  "welcomePage.background": "color.surface.default",
  "welcomePage.progress.background": "color.surface.sunken",
  "welcomePage.progress.foreground": "color.accent.default",
  "welcomePage.tileBackground": "card.bg",
  "welcomePage.tileHoverBackground": "color.surface.hover",
  "welcomePage.tileBorder": "card.border",
  "walkThrough.embeddedEditorBackground": "color.surface.code",
  "walkthrough.stepTitle.foreground": "color.text.primary",
  // Git colors
  "gitDecoration.addedResourceForeground": "color.status.success.text",
  "gitDecoration.modifiedResourceForeground": "color.status.info.text",
  "gitDecoration.deletedResourceForeground": "color.status.danger.text",
  "gitDecoration.renamedResourceForeground": "color.status.info.text",
  "gitDecoration.stageModifiedResourceForeground": "color.status.info.text",
  "gitDecoration.stageDeletedResourceForeground": "color.status.danger.text",
  "gitDecoration.untrackedResourceForeground": "color.status.success.text",
  "gitDecoration.ignoredResourceForeground": "color.text.tertiary",
  "gitDecoration.conflictingResourceForeground": "color.status.warning.text",
  "gitDecoration.submoduleResourceForeground": "color.accent.text",
  "git.blame.editorDecorationForeground": "color.text.tertiary",
  // Source Control Graph colors
  "scmGraph.historyItemHoverLabelForeground": "color.text.on-accent",
  "scmGraph.foreground1": "color.accent.default",
  "scmGraph.foreground2": "color.status.info.border",
  "scmGraph.foreground3": "color.status.success.border",
  "scmGraph.foreground4": "color.status.warning.border",
  "scmGraph.foreground5": "color.status.danger.border",
  "scmGraph.historyItemHoverAdditionsForeground": "color.status.success.text",
  "scmGraph.historyItemHoverDeletionsForeground": "color.status.danger.text",
  "scmGraph.historyItemRefColor": "color.accent.default",
  "scmGraph.historyItemRemoteRefColor": "color.status.info.border",
  "scmGraph.historyItemBaseRefColor": "color.status.warning.text",
  "scmGraph.historyItemHoverDefaultLabelForeground": "color.text.primary",
  "scmGraph.historyItemHoverDefaultLabelBackground": "color.surface.sunken",
  // Settings Editor colors
  "settings.headerForeground": "color.text.primary",
  "settings.modifiedItemIndicator": "color.accent.default",
  "settings.dropdownBackground": "input.bg",
  "settings.dropdownForeground": "input.fg",
  "settings.dropdownBorder": "input.border",
  "settings.dropdownListBorder": "color.border.default",
  "settings.checkboxBackground": "input.bg",
  "settings.checkboxForeground": "input.fg",
  "settings.checkboxBorder": "input.border",
  "settings.rowHoverBackground": { token: "color.text.tertiary", alpha: 0.06 },
  "settings.textInputBackground": "input.bg",
  "settings.textInputForeground": "input.fg",
  "settings.textInputBorder": "input.border",
  "settings.numberInputBackground": "input.bg",
  "settings.numberInputForeground": "input.fg",
  "settings.numberInputBorder": "input.border",
  "settings.focusedRowBackground": {
    token: "color.accent.default",
    alpha: 0.06,
  },
  "settings.focusedRowBorder": "color.focus.ring",
  "settings.headerBorder": "color.border.default",
  "settings.sashBorder": "color.border.default",
  "settings.settingsHeaderHoverForeground": "color.accent.text",
  // Breadcrumbs colors
  "breadcrumb.foreground": "color.text.secondary",
  "breadcrumb.background": "color.surface.default",
  "breadcrumb.focusForeground": "color.text.primary",
  "breadcrumb.activeSelectionForeground": "color.accent.text",
  "breadcrumbPicker.background": "color.surface.raised",
  // Snippets colors
  "editor.snippetTabstopHighlightBackground": {
    token: "color.accent.default",
    alpha: { light: 0.07, dark: 0.12 },
  },
  "editor.snippetTabstopHighlightBorder": {
    token: "color.accent.default",
    alpha: 0,
  },
  "editor.snippetFinalTabstopHighlightBackground": {
    token: "color.accent.default",
    alpha: 0,
  },
  "editor.snippetFinalTabstopHighlightBorder": {
    token: "color.accent.default",
    alpha: 0.6,
  },
  // Symbol Icons colors
  "symbolIcon.arrayForeground": "color.text.secondary",
  "symbolIcon.booleanForeground": "color.status.warning.text",
  "symbolIcon.classForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.colorForeground": "color.accent.text",
  "symbolIcon.constantForeground": "color.status.warning.text",
  "symbolIcon.constructorForeground": "color.status.info.text",
  "symbolIcon.enumeratorForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.enumeratorMemberForeground": "color.status.warning.text",
  "symbolIcon.eventForeground": "color.accent.text",
  "symbolIcon.fieldForeground": "color.text.primary",
  "symbolIcon.fileForeground": "color.text.secondary",
  "symbolIcon.folderForeground": "color.text.secondary",
  "symbolIcon.functionForeground": "color.status.info.text",
  "symbolIcon.interfaceForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.keyForeground": "color.text.primary",
  "symbolIcon.keywordForeground": "color.accent.text",
  "symbolIcon.methodForeground": "color.status.info.text",
  "symbolIcon.moduleForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.namespaceForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.nullForeground": "color.status.warning.text",
  "symbolIcon.numberForeground": "color.status.warning.text",
  "symbolIcon.objectForeground": "color.text.secondary",
  "symbolIcon.operatorForeground": "color.text.secondary",
  "symbolIcon.packageForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.propertyForeground": "color.text.primary",
  "symbolIcon.referenceForeground": "color.text.secondary",
  "symbolIcon.snippetForeground": "color.text.secondary",
  "symbolIcon.stringForeground": "color.status.success.text",
  "symbolIcon.structForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.textForeground": "color.text.primary",
  "symbolIcon.typeParameterForeground": {
    token: { light: "color.wine.600", dark: "color.wine.300" },
  },
  "symbolIcon.unitForeground": "color.status.warning.text",
  "symbolIcon.variableForeground": "color.text.primary",
  // Debug Icons colors
  "debugIcon.breakpointForeground": "color.status.danger.border",
  "debugIcon.breakpointDisabledForeground": "color.text.disabled",
  "debugIcon.breakpointUnverifiedForeground": "color.text.tertiary",
  "debugIcon.breakpointCurrentStackframeForeground":
    "color.status.warning.border",
  "debugIcon.breakpointStackframeForeground": "color.status.success.border",
  "debugIcon.startForeground": "color.status.success.border",
  "debugIcon.pauseForeground": "color.status.info.border",
  "debugIcon.stopForeground": "color.status.danger.border",
  "debugIcon.disconnectForeground": "color.status.danger.border",
  "debugIcon.restartForeground": "color.status.success.border",
  "debugIcon.stepOverForeground": "color.status.info.border",
  "debugIcon.stepIntoForeground": "color.status.info.border",
  "debugIcon.stepOutForeground": "color.status.info.border",
  "debugIcon.continueForeground": "color.status.info.border",
  "debugIcon.stepBackForeground": "color.status.info.border",
  "debugConsole.infoForeground": "color.status.info.text",
  "debugConsole.warningForeground": "color.status.warning.text",
  "debugConsole.errorForeground": "color.status.danger.text",
  "debugConsole.sourceForeground": "color.text.secondary",
  "debugConsoleInputIcon.foreground": "color.accent.text",
  // Notebook colors
  "notebook.editorBackground": "color.surface.default",
  "notebook.cellBorderColor": "color.border.subtle",
  "notebook.cellHoverBackground": { token: "color.text.tertiary", alpha: 0.05 },
  "notebook.cellInsertionIndicator": "color.focus.ring",
  "notebook.cellStatusBarItemHoverBackground": "color.surface.hover",
  "notebook.cellToolbarSeparator": "color.border.default",
  "notebook.cellEditorBackground": "color.surface.code",
  "notebook.focusedCellBackground": {
    token: "color.accent.default",
    alpha: 0.04,
  },
  "notebook.focusedCellBorder": "color.focus.ring",
  "notebook.focusedEditorBorder": "color.focus.ring",
  "notebook.inactiveFocusedCellBorder": "color.border.default",
  "notebook.inactiveSelectedCellBorder": "color.border.default",
  "notebook.outputContainerBackgroundColor": "color.surface.subtle",
  "notebook.outputContainerBorderColor": "color.border.subtle",
  "notebook.selectedCellBackground": {
    token: "color.accent.default",
    alpha: 0.06,
  },
  "notebook.selectedCellBorder": "color.accent.tint-border",
  "notebook.symbolHighlightBackground": {
    token: "color.status.warning.border",
    alpha: 0.12,
  },
  "notebookScrollbarSlider.activeBackground": {
    token: "color.text.tertiary",
    alpha: 0.6,
  },
  "notebookScrollbarSlider.background": {
    token: "color.text.tertiary",
    alpha: 0.3,
  },
  "notebookScrollbarSlider.hoverBackground": {
    token: "color.text.tertiary",
    alpha: 0.45,
  },
  "notebookStatusErrorIcon.foreground": "color.status.danger.border",
  "notebookStatusRunningIcon.foreground": "color.status.info.border",
  "notebookStatusSuccessIcon.foreground": "color.status.success.border",
  "notebookEditorOverviewRuler.runningCellForeground":
    "color.status.info.border",
  // Chart colors
  "charts.foreground": "color.text.primary",
  "charts.lines": { token: "color.text.tertiary", alpha: 0.5 },
  "charts.red": "color.status.danger.border",
  "charts.blue": "color.status.info.border",
  "charts.yellow": {
    token: { light: "color.amber.600", dark: "color.amber.400" },
  },
  "charts.orange": { token: { light: "color.red.400", dark: "color.red.400" } },
  "charts.green": "color.status.success.border",
  "charts.purple": "color.accent.default",
  "chart.line": "color.accent.default",
  "chart.axis": "color.border.default",
  "chart.guide": "color.border.subtle",
  // Ports colors
  "ports.iconRunningProcessForeground": "color.status.success.border",
  // Comments View colors
  "commentsView.resolvedIcon": "color.text.tertiary",
  "commentsView.unresolvedIcon": "color.accent.default",
  // Action Bar colors
  "actionBar.toggledBackground": "color.surface.selected",
  // Simple Find Widget colors
  "simpleFindWidget.sashBorder": "color.border.default",
  // Gauge colors
  "gauge.background": "color.accent.default",
  "gauge.foreground": { token: "color.accent.default", alpha: 0.3 },
  "gauge.border": "color.border.default",
  "gauge.warningBackground": "color.status.warning.border",
  "gauge.warningForeground": {
    token: "color.status.warning.border",
    alpha: 0.3,
  },
  "gauge.errorBackground": "color.status.danger.border",
  "gauge.errorForeground": { token: "color.status.danger.border", alpha: 0.3 },
  // Markdown
  "markdownAlert.note.foreground": "color.status.info.text",
  "markdownAlert.tip.foreground": "color.status.success.text",
  "markdownAlert.important.foreground": "color.accent.text",
  "markdownAlert.warning.foreground": "color.status.warning.text",
  "markdownAlert.caution.foreground": "color.status.danger.text",
  // Agent Session colors
  "agentSessionReadIndicator.foreground": "color.text.tertiary",
  "agentSessionSelectedBadge.border": "color.accent.text",
  "agentSessionSelectedUnfocusedBadge.border": "color.border.default",
  "agentStatusIndicator.background": "color.surface.hover",
  "aiCustomizationManagement.sashBorder": "color.border.default",
};

/**
 * Every workbench text colour and the background stack it sits on, as
 * checked by `pnpm check:contrast`.
 *
 * @example
 * ```ts
 * import { TEXT_PAIRS } from "./workbench-colors.js";
 *
 * for (const { fg, bg } of TEXT_PAIRS) console.log(fg, "on", bg.join(" + "));
 * ```
 */
export const TEXT_PAIRS: readonly TextPair[] = [
  { fg: "surface.foreground", bg: ["surface.background"] },
  { fg: "modernTab.activeForeground", bg: ["modernTab.activeBackground"] },
  { fg: "modernTab.hoverForeground", bg: ["modernTab.hoverBackground"] },
  {
    fg: "modernEditorTab.activeForeground",
    bg: ["modernEditorTab.activeBackground"],
  },
  {
    fg: "modernEditorTab.hoverForeground",
    bg: ["modernEditorTab.hoverBackground"],
  },
  {
    fg: "modernActivityBarItem.activeForeground",
    bg: ["modernActivityBarItem.activeBackground"],
  },
  {
    fg: "modernActivityBarItem.hoverForeground",
    bg: ["modernActivityBarItem.hoverBackground"],
  },
  { fg: "textLink.foreground", bg: ["editor.background"] },
  { fg: "textLink.activeForeground", bg: ["editor.background"] },
  { fg: "textLink.foreground", bg: ["sideBar.background"] },
  { fg: "textLink.activeForeground", bg: ["sideBar.background"] },
  { fg: "textLink.foreground", bg: ["editorWidget.background"] },
  { fg: "textPreformat.foreground", bg: ["textPreformat.background"] },
  { fg: "foreground", bg: ["editor.background"] },
  { fg: "descriptionForeground", bg: ["editor.background"] },
  { fg: "errorForeground", bg: ["editor.background"] },
  { fg: "foreground", bg: ["sideBar.background"] },
  { fg: "descriptionForeground", bg: ["sideBar.background"] },
  { fg: "errorForeground", bg: ["sideBar.background"] },
  { fg: "foreground", bg: ["editorWidget.background"] },
  { fg: "descriptionForeground", bg: ["editorWidget.background"] },
  { fg: "editorActionList.foreground", bg: ["editorActionList.background"] },
  {
    fg: "editorActionList.focusForeground",
    bg: ["editorActionList.focusBackground"],
  },
  { fg: "button.foreground", bg: ["button.background"] },
  { fg: "button.foreground", bg: ["button.hoverBackground"] },
  { fg: "button.secondaryForeground", bg: ["button.secondaryBackground"] },
  { fg: "button.secondaryForeground", bg: ["button.secondaryHoverBackground"] },
  { fg: "radio.activeForeground", bg: ["radio.activeBackground"] },
  { fg: "radio.inactiveForeground", bg: ["radio.inactiveBackground"] },
  { fg: "radio.inactiveForeground", bg: ["radio.inactiveHoverBackground"] },
  {
    fg: "inputValidation.errorForeground",
    bg: ["inputValidation.errorBackground"],
  },
  {
    fg: "inputValidation.infoForeground",
    bg: ["inputValidation.infoBackground"],
  },
  {
    fg: "inputValidation.warningForeground",
    bg: ["inputValidation.warningBackground"],
  },
  { fg: "dropdown.foreground", bg: ["dropdown.background"] },
  { fg: "dropdown.foreground", bg: ["dropdown.listBackground"] },
  { fg: "input.foreground", bg: ["input.background"] },
  { fg: "input.placeholderForeground", bg: ["input.background"] },
  {
    fg: "inputOption.activeForeground",
    bg: ["input.background", "inputOption.activeBackground"],
  },
  { fg: "checkbox.foreground", bg: ["checkbox.background"] },
  { fg: "badge.foreground", bg: ["badge.background"] },
  { fg: "list.highlightForeground", bg: ["sideBar.background"] },
  { fg: "list.errorForeground", bg: ["sideBar.background"] },
  { fg: "list.warningForeground", bg: ["sideBar.background"] },
  { fg: "list.invalidItemForeground", bg: ["sideBar.background"] },
  { fg: "list.deemphasizedForeground", bg: ["sideBar.background"] },
  {
    fg: "list.activeSelectionForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.focusHighlightForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.focusForeground",
    bg: ["sideBar.background", "list.focusBackground"],
  },
  {
    fg: "list.focusHighlightForeground",
    bg: ["sideBar.background", "list.focusBackground"],
  },
  {
    fg: "list.hoverForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "list.inactiveSelectionForeground",
    bg: ["sideBar.background", "list.inactiveSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["sideBar.background", "list.inactiveSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["sideBar.background", "list.filterMatchBackground"],
  },
  { fg: "list.highlightForeground", bg: ["editorWidget.background"] },
  { fg: "list.errorForeground", bg: ["editorWidget.background"] },
  { fg: "list.warningForeground", bg: ["editorWidget.background"] },
  { fg: "list.invalidItemForeground", bg: ["editorWidget.background"] },
  { fg: "list.deemphasizedForeground", bg: ["editorWidget.background"] },
  {
    fg: "list.activeSelectionForeground",
    bg: ["editorWidget.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.focusHighlightForeground",
    bg: ["editorWidget.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["editorWidget.background", "list.activeSelectionBackground"],
  },
  {
    fg: "list.focusForeground",
    bg: ["editorWidget.background", "list.focusBackground"],
  },
  {
    fg: "list.focusHighlightForeground",
    bg: ["editorWidget.background", "list.focusBackground"],
  },
  {
    fg: "list.hoverForeground",
    bg: ["editorWidget.background", "list.hoverBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["editorWidget.background", "list.hoverBackground"],
  },
  {
    fg: "list.inactiveSelectionForeground",
    bg: ["editorWidget.background", "list.inactiveSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["editorWidget.background", "list.inactiveSelectionBackground"],
  },
  {
    fg: "list.highlightForeground",
    bg: ["editorWidget.background", "list.filterMatchBackground"],
  },
  { fg: "activityBar.foreground", bg: ["activityBar.background"] },
  { fg: "activityBar.inactiveForeground", bg: ["activityBar.background"] },
  { fg: "activityBarTop.foreground", bg: ["sideBar.background"] },
  { fg: "activityBarTop.inactiveForeground", bg: ["sideBar.background"] },
  { fg: "activityBarBadge.foreground", bg: ["activityBarBadge.background"] },
  {
    fg: "activityWarningBadge.foreground",
    bg: ["activityWarningBadge.background"],
  },
  {
    fg: "activityErrorBadge.foreground",
    bg: ["activityErrorBadge.background"],
  },
  { fg: "profileBadge.foreground", bg: ["profileBadge.background"] },
  { fg: "sideBar.foreground", bg: ["sideBar.background"] },
  { fg: "sideBarTitle.foreground", bg: ["sideBarTitle.background"] },
  {
    fg: "sideBarSectionHeader.foreground",
    bg: ["sideBarSectionHeader.background"],
  },
  { fg: "sideBar.foreground", bg: ["sideBarStickyScroll.background"] },
  {
    fg: "editorGroup.dropIntoPromptForeground",
    bg: ["editorGroup.dropIntoPromptBackground"],
  },
  { fg: "tab.activeForeground", bg: ["tab.activeBackground"] },
  { fg: "tab.unfocusedActiveForeground", bg: ["tab.activeBackground"] },
  { fg: "tab.selectedForeground", bg: ["tab.selectedBackground"] },
  { fg: "tab.inactiveForeground", bg: ["tab.inactiveBackground"] },
  { fg: "tab.unfocusedInactiveForeground", bg: ["tab.inactiveBackground"] },
  { fg: "tab.hoverForeground", bg: ["tab.hoverBackground"] },
  { fg: "tab.unfocusedHoverForeground", bg: ["tab.hoverBackground"] },
  {
    fg: "inlineEdit.gutterIndicator.primaryForeground",
    bg: ["inlineEdit.gutterIndicator.primaryBackground"],
  },
  {
    fg: "inlineEdit.gutterIndicator.secondaryForeground",
    bg: ["inlineEdit.gutterIndicator.secondaryBackground"],
  },
  {
    fg: "inlineEdit.gutterIndicator.successfulForeground",
    bg: ["inlineEdit.gutterIndicator.successfulBackground"],
  },
  { fg: "editor.foreground", bg: ["editor.background"] },
  { fg: "editorLineNumber.foreground", bg: ["editor.background"] },
  { fg: "editorLineNumber.activeForeground", bg: ["editor.background"] },
  { fg: "editor.placeholder.foreground", bg: ["editor.background"] },
  { fg: "editorCodeLens.foreground", bg: ["editor.background"] },
  { fg: "editor.foldPlaceholderForeground", bg: ["editor.background"] },
  { fg: "editorLink.activeForeground", bg: ["editor.background"] },
  { fg: "search.resultsInfoForeground", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground1", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground2", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground3", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground4", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground5", bg: ["editor.background"] },
  { fg: "editorBracketHighlight.foreground6", bg: ["editor.background"] },
  {
    fg: "editorBracketHighlight.unexpectedBracket.foreground",
    bg: ["editor.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.selectionBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.inactiveSelectionBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.selectionHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.wordHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.wordHighlightStrongBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.wordHighlightTextBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.findMatchHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.findRangeHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.hoverHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.lineHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.rangeHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.symbolHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.linkedEditingBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editorBracketMatch.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.foldBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editorUnicodeHighlight.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editorCommentsWidget.rangeBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editorCommentsWidget.rangeActiveBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "inlineEdit.originalChangedTextBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "inlineEdit.modifiedChangedTextBackground"],
  },
  {
    fg: "editor.selectionForeground",
    bg: ["editor.background", "editor.selectionBackground"],
  },
  {
    fg: "editor.findMatchForeground",
    bg: ["editor.background", "editor.findMatchBackground"],
  },
  {
    fg: "editor.findMatchHighlightForeground",
    bg: ["editor.background", "editor.findMatchHighlightBackground"],
  },
  {
    fg: "editorBracketMatch.foreground",
    bg: ["editor.background", "editorBracketMatch.background"],
  },
  {
    fg: "editorLineNumber.activeForeground",
    bg: ["editor.background", "editor.lineHighlightBackground"],
  },
  {
    fg: "editorInlayHint.foreground",
    bg: ["editor.background", "editorInlayHint.background"],
  },
  {
    fg: "editorInlayHint.typeForeground",
    bg: ["editor.background", "editorInlayHint.typeBackground"],
  },
  {
    fg: "editorInlayHint.parameterForeground",
    bg: ["editor.background", "editorInlayHint.parameterBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "diffEditor.insertedLineBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "diffEditor.removedLineBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "diffEditor.unchangedCodeBackground"],
  },
  {
    fg: "editor.foreground",
    bg: [
      "editor.background",
      "diffEditor.insertedLineBackground",
      "diffEditor.insertedTextBackground",
    ],
  },
  {
    fg: "editor.foreground",
    bg: [
      "editor.background",
      "diffEditor.removedLineBackground",
      "diffEditor.removedTextBackground",
    ],
  },
  {
    fg: "diffEditor.unchangedRegionForeground",
    bg: ["diffEditor.unchangedRegionBackground"],
  },
  { fg: "foreground", bg: ["multiDiffEditor.headerBackground"] },
  { fg: "chat.slashCommandForeground", bg: ["chat.slashCommandBackground"] },
  { fg: "chat.avatarForeground", bg: ["chat.avatarBackground"] },
  { fg: "foreground", bg: ["chat.requestBackground"] },
  { fg: "foreground", bg: ["chat.requestBubbleBackground"] },
  { fg: "foreground", bg: ["chat.requestBubbleHoverBackground"] },
  { fg: "chat.editedFileForeground", bg: ["sideBar.background"] },
  { fg: "chat.linesAddedForeground", bg: ["sideBar.background"] },
  { fg: "chat.linesRemovedForeground", bg: ["sideBar.background"] },
  { fg: "chat.editedFileForeground", bg: ["panel.background"] },
  { fg: "chat.linesAddedForeground", bg: ["panel.background"] },
  { fg: "chat.linesRemovedForeground", bg: ["panel.background"] },
  { fg: "agentsPanel.foreground", bg: ["agentsPanel.background"] },
  { fg: "agentsChatInput.foreground", bg: ["agentsChatInput.background"] },
  {
    fg: "agentsChatInput.placeholderForeground",
    bg: ["agentsChatInput.background"],
  },
  {
    fg: "agentsNewSessionButton.foreground",
    bg: ["agentsNewSessionButton.background"],
  },
  {
    fg: "agentsNewSessionButton.foreground",
    bg: ["agentsNewSessionButton.hoverBackground"],
  },
  { fg: "agentsBadge.foreground", bg: ["agentsBadge.background"] },
  { fg: "agentsUnreadBadge.foreground", bg: ["agentsUnreadBadge.background"] },
  { fg: "activeSessionView.foreground", bg: ["activeSessionView.background"] },
  {
    fg: "inactiveSessionView.foreground",
    bg: ["inactiveSessionView.background"],
  },
  { fg: "agentsMobileDiff.addedForeground", bg: ["agentsPanel.background"] },
  { fg: "agentsMobileDiff.modifiedForeground", bg: ["agentsPanel.background"] },
  { fg: "agentsMobileDiff.deletedForeground", bg: ["agentsPanel.background"] },
  { fg: "inlineChat.foreground", bg: ["inlineChat.background"] },
  {
    fg: "inlineChatInput.placeholderForeground",
    bg: ["inlineChatInput.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "inlineChatDiff.inserted"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "inlineChatDiff.removed"],
  },
  {
    fg: "editorWidget.foreground",
    bg: ["editorMarkerNavigationError.headerBackground"],
  },
  {
    fg: "editorWidget.foreground",
    bg: ["editorMarkerNavigationWarning.headerBackground"],
  },
  {
    fg: "editorWidget.foreground",
    bg: ["editorMarkerNavigationInfo.headerBackground"],
  },
  { fg: "editorWidget.foreground", bg: ["editorWidget.background"] },
  {
    fg: "editorSuggestWidget.foreground",
    bg: ["editorSuggestWidget.background"],
  },
  {
    fg: "editorSuggestWidget.highlightForeground",
    bg: ["editorSuggestWidget.background"],
  },
  {
    fg: "editorSuggestWidgetStatus.foreground",
    bg: ["editorSuggestWidget.background"],
  },
  {
    fg: "editorSuggestWidget.selectedForeground",
    bg: ["editorSuggestWidget.selectedBackground"],
  },
  {
    fg: "editorSuggestWidget.focusHighlightForeground",
    bg: ["editorSuggestWidget.selectedBackground"],
  },
  { fg: "editorHoverWidget.foreground", bg: ["editorHoverWidget.background"] },
  {
    fg: "editorHoverWidget.highlightForeground",
    bg: ["editorHoverWidget.background"],
  },
  {
    fg: "editorHoverWidget.foreground",
    bg: ["editorHoverWidget.statusBarBackground"],
  },
  { fg: "editorGhostText.foreground", bg: ["editor.background"] },
  { fg: "editor.foreground", bg: ["editorStickyScroll.background"] },
  { fg: "editor.foreground", bg: ["editorStickyScrollHover.background"] },
  { fg: "editorWidget.foreground", bg: ["debugExceptionWidget.background"] },
  { fg: "editor.foreground", bg: ["peekViewEditor.background"] },
  {
    fg: "editor.foreground",
    bg: [
      "peekViewEditor.background",
      "peekViewEditor.matchHighlightBackground",
    ],
  },
  { fg: "peekViewResult.fileForeground", bg: ["peekViewResult.background"] },
  { fg: "peekViewResult.lineForeground", bg: ["peekViewResult.background"] },
  {
    fg: "peekViewResult.lineForeground",
    bg: [
      "peekViewResult.background",
      "peekViewResult.matchHighlightBackground",
    ],
  },
  {
    fg: "peekViewResult.selectionForeground",
    bg: ["peekViewResult.selectionBackground"],
  },
  {
    fg: "peekViewTitleDescription.foreground",
    bg: ["peekViewTitle.background"],
  },
  { fg: "peekViewTitleLabel.foreground", bg: ["peekViewTitle.background"] },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.currentHeaderBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.currentContentBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.incomingHeaderBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.incomingContentBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.commonContentBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "merge.commonHeaderBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "mergeEditor.change.word.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "mergeEditor.conflictingLines.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "mergeEditor.changeBase.word.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "mergeEditor.conflict.input1.background"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "mergeEditor.conflict.input2.background"],
  },
  { fg: "foreground", bg: ["panel.background"] },
  { fg: "panelTitle.activeForeground", bg: ["panel.background"] },
  { fg: "panelTitle.inactiveForeground", bg: ["panel.background"] },
  { fg: "panelTitleBadge.foreground", bg: ["panelTitleBadge.background"] },
  {
    fg: "panelSectionHeader.foreground",
    bg: ["panelSectionHeader.background"],
  },
  { fg: "editor.foreground", bg: ["outputView.background"] },
  {
    fg: "statusBarItem.errorForeground",
    bg: ["statusBarItem.errorBackground"],
  },
  {
    fg: "statusBarItem.errorHoverForeground",
    bg: ["statusBarItem.errorHoverBackground"],
  },
  {
    fg: "statusBarItem.warningForeground",
    bg: ["statusBarItem.warningBackground"],
  },
  {
    fg: "statusBarItem.warningHoverForeground",
    bg: ["statusBarItem.warningHoverBackground"],
  },
  {
    fg: "statusBarItem.offlineForeground",
    bg: ["statusBarItem.offlineBackground"],
  },
  {
    fg: "statusBarItem.offlineHoverForeground",
    bg: ["statusBarItem.offlineHoverBackground"],
  },
  { fg: "statusBar.foreground", bg: ["statusBar.background"] },
  { fg: "statusBar.foreground", bg: ["statusBarItem.activeBackground"] },
  {
    fg: "statusBar.debuggingForeground",
    bg: ["statusBar.debuggingBackground"],
  },
  { fg: "statusBar.noFolderForeground", bg: ["statusBar.noFolderBackground"] },
  {
    fg: "statusBarItem.hoverForeground",
    bg: ["statusBarItem.hoverBackground"],
  },
  {
    fg: "statusBarItem.prominentForeground",
    bg: ["statusBarItem.prominentBackground"],
  },
  {
    fg: "statusBarItem.prominentHoverForeground",
    bg: ["statusBarItem.prominentHoverBackground"],
  },
  {
    fg: "statusBarItem.remoteForeground",
    bg: ["statusBarItem.remoteBackground"],
  },
  {
    fg: "statusBarItem.remoteHoverForeground",
    bg: ["statusBarItem.remoteHoverBackground"],
  },
  { fg: "titleBar.activeForeground", bg: ["titleBar.activeBackground"] },
  { fg: "titleBar.inactiveForeground", bg: ["titleBar.inactiveBackground"] },
  { fg: "menubar.selectionForeground", bg: ["menubar.selectionBackground"] },
  { fg: "menu.foreground", bg: ["menu.background"] },
  { fg: "menu.selectionForeground", bg: ["menu.selectionBackground"] },
  { fg: "commandCenter.foreground", bg: ["commandCenter.background"] },
  { fg: "commandCenter.inactiveForeground", bg: ["commandCenter.background"] },
  {
    fg: "commandCenter.activeForeground",
    bg: ["commandCenter.activeBackground"],
  },
  { fg: "commandCenter.foreground", bg: ["commandCenter.debuggingBackground"] },
  {
    fg: "notificationCenterHeader.foreground",
    bg: ["notificationCenterHeader.background"],
  },
  { fg: "notifications.foreground", bg: ["notifications.background"] },
  { fg: "notificationLink.foreground", bg: ["notifications.background"] },
  { fg: "banner.foreground", bg: ["banner.background"] },
  {
    fg: "extensionButton.prominentForeground",
    bg: ["extensionButton.prominentBackground"],
  },
  {
    fg: "extensionButton.prominentForeground",
    bg: ["extensionButton.prominentHoverBackground"],
  },
  { fg: "extensionButton.foreground", bg: ["extensionButton.background"] },
  { fg: "extensionButton.foreground", bg: ["extensionButton.hoverBackground"] },
  {
    fg: "extensionBadge.remoteForeground",
    bg: ["extensionBadge.remoteBackground"],
  },
  { fg: "quickInput.foreground", bg: ["quickInput.background"] },
  { fg: "pickerGroup.foreground", bg: ["quickInput.background"] },
  {
    fg: "quickInputList.focusForeground",
    bg: ["quickInputList.focusBackground"],
  },
  { fg: "quickInput.foreground", bg: ["quickInputTitle.background"] },
  { fg: "keybindingLabel.foreground", bg: ["keybindingLabel.background"] },
  { fg: "foreground", bg: ["keybindingTable.headerBackground"] },
  {
    fg: "foreground",
    bg: ["editor.background", "keybindingTable.rowsBackground"],
  },
  { fg: "terminal.ansiBlack", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.foreground", bg: ["terminal.ansiBlack"], themes: ["dark"] },
  { fg: "terminal.ansiRed", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.ansiRed", bg: ["terminal.background"], themes: ["dark"] },
  { fg: "terminal.ansiGreen", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.ansiGreen", bg: ["terminal.background"], themes: ["dark"] },
  { fg: "terminal.ansiYellow", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.ansiYellow", bg: ["terminal.background"], themes: ["dark"] },
  { fg: "terminal.ansiBlue", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.ansiBlue", bg: ["terminal.background"], themes: ["dark"] },
  {
    fg: "terminal.ansiMagenta",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  { fg: "terminal.ansiMagenta", bg: ["terminal.background"], themes: ["dark"] },
  { fg: "terminal.ansiCyan", bg: ["terminal.background"], themes: ["light"] },
  { fg: "terminal.ansiCyan", bg: ["terminal.background"], themes: ["dark"] },
  { fg: "terminal.foreground", bg: ["terminal.ansiWhite"], themes: ["light"] },
  { fg: "terminal.ansiWhite", bg: ["terminal.background"], themes: ["dark"] },
  {
    fg: "terminal.ansiBrightBlack",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightBlack",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightRed",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightRed",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightGreen",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightGreen",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightYellow",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightYellow",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightBlue",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightBlue",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightMagenta",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightMagenta",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.ansiBrightCyan",
    bg: ["terminal.background"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightCyan",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.ansiBrightWhite"],
    themes: ["light"],
  },
  {
    fg: "terminal.ansiBrightWhite",
    bg: ["terminal.background"],
    themes: ["dark"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.background", "terminal.selectionBackground"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.background", "terminal.inactiveSelectionBackground"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.background", "terminal.findMatchBackground"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.background", "terminal.findMatchHighlightBackground"],
  },
  {
    fg: "terminal.foreground",
    bg: ["terminal.background", "terminal.hoverHighlightBackground"],
  },
  {
    fg: "terminal.selectionForeground",
    bg: ["terminal.background", "terminal.selectionBackground"],
  },
  { fg: "terminal.foreground", bg: ["terminal.background"] },
  { fg: "terminal.initialHintForeground", bg: ["terminal.background"] },
  { fg: "terminal.foreground", bg: ["terminalStickyScroll.background"] },
  { fg: "terminal.foreground", bg: ["terminalStickyScrollHover.background"] },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.stackFrameHighlightBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.focusedStackFrameHighlightBackground"],
  },
  {
    fg: "editor.inlineValuesForeground",
    bg: ["editor.background", "editor.inlineValuesBackground"],
  },
  {
    fg: "debugView.exceptionLabelForeground",
    bg: ["debugView.exceptionLabelBackground"],
  },
  {
    fg: "debugView.stateLabelForeground",
    bg: ["debugView.stateLabelBackground"],
  },
  { fg: "debugTokenExpression.name", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.value", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.string", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.boolean", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.number", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.error", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.type", bg: ["sideBar.background"] },
  { fg: "debugTokenExpression.name", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.value", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.string", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.boolean", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.number", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.error", bg: ["editorHoverWidget.background"] },
  { fg: "debugTokenExpression.type", bg: ["editorHoverWidget.background"] },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "testing.message.error.lineBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "testing.message.info.lineBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "testing.coveredBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "testing.uncoveredBackground"],
  },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "testing.uncoveredBranchBackground"],
  },
  {
    fg: "testing.message.info.decorationForeground",
    bg: ["editor.background", "testing.message.info.lineBackground"],
  },
  { fg: "editorWidget.foreground", bg: ["testing.peekHeaderBackground"] },
  {
    fg: "editorWidget.foreground",
    bg: ["testing.messagePeekHeaderBackground"],
  },
  {
    fg: "testing.coverCountBadgeForeground",
    bg: ["testing.coverCountBadgeBackground"],
  },
  {
    fg: "testing.message.error.badgeForeground",
    bg: ["testing.message.error.badgeBackground"],
  },
  { fg: "foreground", bg: ["welcomePage.background"] },
  { fg: "descriptionForeground", bg: ["welcomePage.background"] },
  { fg: "textLink.foreground", bg: ["welcomePage.background"] },
  { fg: "foreground", bg: ["welcomePage.tileBackground"] },
  { fg: "descriptionForeground", bg: ["welcomePage.tileBackground"] },
  {
    fg: "walkthrough.stepTitle.foreground",
    bg: ["welcomePage.tileBackground"],
  },
  { fg: "foreground", bg: ["welcomePage.tileHoverBackground"] },
  {
    fg: "walkthrough.stepTitle.foreground",
    bg: ["welcomePage.tileHoverBackground"],
  },
  { fg: "editor.foreground", bg: ["walkThrough.embeddedEditorBackground"] },
  { fg: "gitDecoration.addedResourceForeground", bg: ["sideBar.background"] },
  {
    fg: "gitDecoration.addedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  { fg: "gitDecoration.addedResourceForeground", bg: ["tab.activeBackground"] },
  {
    fg: "gitDecoration.addedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.addedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.modifiedResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.modifiedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.modifiedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.modifiedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.modifiedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  { fg: "gitDecoration.deletedResourceForeground", bg: ["sideBar.background"] },
  {
    fg: "gitDecoration.deletedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.deletedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.deletedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.deletedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  { fg: "gitDecoration.renamedResourceForeground", bg: ["sideBar.background"] },
  {
    fg: "gitDecoration.renamedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.renamedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.renamedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.renamedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.stageModifiedResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.stageModifiedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.stageModifiedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.stageModifiedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.stageModifiedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.stageDeletedResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.stageDeletedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.stageDeletedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.stageDeletedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.stageDeletedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.untrackedResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.untrackedResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.untrackedResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.untrackedResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.untrackedResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  { fg: "gitDecoration.ignoredResourceForeground", bg: ["sideBar.background"] },
  {
    fg: "gitDecoration.ignoredResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.ignoredResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.ignoredResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.ignoredResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.conflictingResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.conflictingResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.conflictingResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.conflictingResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.conflictingResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  {
    fg: "gitDecoration.submoduleResourceForeground",
    bg: ["sideBar.background"],
  },
  {
    fg: "gitDecoration.submoduleResourceForeground",
    bg: ["editorGroupHeader.tabsBackground"],
  },
  {
    fg: "gitDecoration.submoduleResourceForeground",
    bg: ["tab.activeBackground"],
  },
  {
    fg: "gitDecoration.submoduleResourceForeground",
    bg: ["sideBar.background", "list.activeSelectionBackground"],
  },
  {
    fg: "gitDecoration.submoduleResourceForeground",
    bg: ["sideBar.background", "list.hoverBackground"],
  },
  { fg: "git.blame.editorDecorationForeground", bg: ["editor.background"] },
  {
    fg: "git.blame.editorDecorationForeground",
    bg: ["editor.background", "editor.lineHighlightBackground"],
  },
  {
    fg: "scmGraph.historyItemHoverLabelForeground",
    bg: ["scmGraph.historyItemRefColor"],
  },
  {
    fg: "scmGraph.historyItemHoverDefaultLabelForeground",
    bg: ["scmGraph.historyItemHoverDefaultLabelBackground"],
  },
  {
    fg: "scmGraph.historyItemHoverAdditionsForeground",
    bg: ["editorHoverWidget.background"],
  },
  {
    fg: "scmGraph.historyItemHoverDeletionsForeground",
    bg: ["editorHoverWidget.background"],
  },
  {
    fg: "scmGraph.historyItemHoverLabelForeground",
    bg: ["scmGraph.historyItemRemoteRefColor"],
  },
  {
    fg: "scmGraph.historyItemHoverLabelForeground",
    bg: ["scmGraph.historyItemBaseRefColor"],
  },
  { fg: "settings.headerForeground", bg: ["editor.background"] },
  { fg: "settings.settingsHeaderHoverForeground", bg: ["editor.background"] },
  { fg: "settings.dropdownForeground", bg: ["settings.dropdownBackground"] },
  { fg: "settings.textInputForeground", bg: ["settings.textInputBackground"] },
  {
    fg: "settings.numberInputForeground",
    bg: ["settings.numberInputBackground"],
  },
  { fg: "settings.checkboxForeground", bg: ["settings.checkboxBackground"] },
  {
    fg: "foreground",
    bg: ["editor.background", "settings.rowHoverBackground"],
  },
  {
    fg: "descriptionForeground",
    bg: ["editor.background", "settings.rowHoverBackground"],
  },
  {
    fg: "foreground",
    bg: ["editor.background", "settings.focusedRowBackground"],
  },
  {
    fg: "descriptionForeground",
    bg: ["editor.background", "settings.focusedRowBackground"],
  },
  { fg: "breadcrumb.foreground", bg: ["breadcrumb.background"] },
  { fg: "breadcrumb.focusForeground", bg: ["breadcrumb.background"] },
  { fg: "breadcrumb.activeSelectionForeground", bg: ["breadcrumb.background"] },
  {
    fg: "editor.foreground",
    bg: ["editor.background", "editor.snippetTabstopHighlightBackground"],
  },
  { fg: "debugConsole.infoForeground", bg: ["panel.background"] },
  { fg: "debugConsole.warningForeground", bg: ["panel.background"] },
  { fg: "debugConsole.errorForeground", bg: ["panel.background"] },
  { fg: "debugConsole.sourceForeground", bg: ["panel.background"] },
  { fg: "editor.foreground", bg: ["notebook.cellEditorBackground"] },
  {
    fg: "foreground",
    bg: ["notebook.editorBackground", "notebook.cellHoverBackground"],
  },
  {
    fg: "foreground",
    bg: ["notebook.editorBackground", "notebook.focusedCellBackground"],
  },
  {
    fg: "foreground",
    bg: ["notebook.editorBackground", "notebook.selectedCellBackground"],
  },
  { fg: "foreground", bg: ["notebook.outputContainerBackgroundColor"] },
  {
    fg: "foreground",
    bg: ["notebook.editorBackground", "notebook.symbolHighlightBackground"],
  },
  { fg: "charts.foreground", bg: ["editor.background"] },
  { fg: "charts.foreground", bg: ["sideBar.background"] },
  { fg: "markdownAlert.note.foreground", bg: ["editor.background"] },
  { fg: "markdownAlert.tip.foreground", bg: ["editor.background"] },
  { fg: "markdownAlert.important.foreground", bg: ["editor.background"] },
  { fg: "markdownAlert.warning.foreground", bg: ["editor.background"] },
  { fg: "markdownAlert.caution.foreground", bg: ["editor.background"] },
  { fg: "markdownAlert.note.foreground", bg: ["editorHoverWidget.background"] },
  { fg: "markdownAlert.tip.foreground", bg: ["editorHoverWidget.background"] },
  {
    fg: "markdownAlert.important.foreground",
    bg: ["editorHoverWidget.background"],
  },
  {
    fg: "markdownAlert.warning.foreground",
    bg: ["editorHoverWidget.background"],
  },
  {
    fg: "markdownAlert.caution.foreground",
    bg: ["editorHoverWidget.background"],
  },
  { fg: "titleBar.activeForeground", bg: ["agentStatusIndicator.background"] },
];

/**
 * The highlights VS Code paints over the caret line: the caret can sit on a
 * word, bracket, tab stop or debug frame, so these are checked on top of
 * `editor.lineHighlightBackground` as well as on the plain editor.
 */
const CARET_LINE_HIGHLIGHTS = [
  "editor.wordHighlightBackground",
  "editor.wordHighlightStrongBackground",
  "editor.wordHighlightTextBackground",
  "editorBracketMatch.background",
  "editor.linkedEditingBackground",
  "editor.snippetTabstopHighlightBackground",
  "editor.symbolHighlightBackground",
  "editor.rangeHighlightBackground",
  "editor.hoverHighlightBackground",
  "editor.stackFrameHighlightBackground",
  "editor.focusedStackFrameHighlightBackground",
] as const;

/**
 * The highlight whose text VS Code repaints with its own foreground
 * (`editor.findMatchHighlightForeground`), so syntax colours never sit on it.
 */
const REPAINTED_HIGHLIGHTS: ReadonlySet<string> = new Set([
  "editor.findMatchHighlightBackground",
]);

/**
 * Every background stack the editor draws under code that keeps its syntax
 * colours: each highlight `TEXT_PAIRS` checks `editor.foreground` on, less
 * the ones VS Code repaints, plus the caret-line highlights over the caret
 * line.
 */
const SYNTAX_HIGHLIGHT_STACKS: readonly TextPair["bg"][] = [
  ...TEXT_PAIRS.filter(
    ({ fg, bg }) =>
      fg === "editor.foreground" &&
      bg.length > 1 &&
      bg[0] === "editor.background" &&
      !bg.some((key) => REPAINTED_HIGHLIGHTS.has(key)),
  ).map(({ bg }) => bg),
  ...CARET_LINE_HIGHLIGHTS.map((key): TextPair["bg"] => [
    "editor.background",
    "editor.lineHighlightBackground",
    key,
  ]),
];

/**
 * Every syntax role on every highlight it can sit on (decision 0007,
 * tracker: M3L-223). A pair's `fg` is `syntax.<role>`: the foreground of the
 * built theme's `tokenColors` rule named after the role, which the contrast
 * gate reads next to the workbench colours.
 *
 * @example
 * ```ts
 * import { SYNTAX_HIGHLIGHT_PAIRS } from "./workbench-colors.js";
 *
 * SYNTAX_HIGHLIGHT_PAIRS.some(
 *   ({ fg, bg }) =>
 *     fg === "syntax.comment" && bg.includes("editor.selectionBackground"),
 * ); // true
 * ```
 */
export const SYNTAX_HIGHLIGHT_PAIRS: readonly TextPair[] =
  SYNTAX_ROLE_NAMES.flatMap((role) =>
    SYNTAX_HIGHLIGHT_STACKS.map((bg) => ({ fg: `syntax.${role}`, bg })),
  );
