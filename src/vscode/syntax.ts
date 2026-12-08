/**
 * The syntax colour roles of ADR 0001 (`docs/decisions/0001-syntax-colours-from-existing-roles.md`):
 * which m3l token supplies each role, and which TextMate scopes and semantic
 * token types each role colours.
 */
import type { Palette } from "./palette.js";
import type { ThemeVariant } from "./theme.js";

/**
 * The nine syntax roles, in ADR 0001 table order.
 *
 * @example
 * ```ts
 * import { SYNTAX_ROLE_NAMES } from "./syntax.js";
 *
 * SYNTAX_ROLE_NAMES[0]; // "foreground"
 * ```
 */
export const SYNTAX_ROLE_NAMES: readonly [
  "foreground",
  "punctuation",
  "comment",
  "keyword",
  "type",
  "function",
  "string",
  "constant",
  "invalid",
] = [
  "foreground",
  "punctuation",
  "comment",
  "keyword",
  "type",
  "function",
  "string",
  "constant",
  "invalid",
];

/**
 * One of {@link SYNTAX_ROLE_NAMES}.
 *
 * @example
 * ```ts
 * import type { SyntaxRole } from "./syntax.js";
 *
 * const role: SyntaxRole = "keyword";
 * ```
 */
export type SyntaxRole = (typeof SYNTAX_ROLE_NAMES)[number];

/**
 * Syntax role to the m3l token id that supplies its colour: one id for both
 * variants, or one per variant. Must equal `SYNTAX_ROLES` in
 * `bin/lib/contrast.mjs`, which checks these tokens' contrast.
 *
 * @example
 * ```ts
 * import { SYNTAX_ROLE_TOKENS } from "./syntax.js";
 *
 * SYNTAX_ROLE_TOKENS.comment; // "color.text.tertiary"
 * ```
 */
export const SYNTAX_ROLE_TOKENS: Readonly<
  Record<SyntaxRole, string | Readonly<Record<ThemeVariant, string>>>
> = {
  foreground: "color.text.primary",
  punctuation: "color.text.secondary",
  comment: "color.text.tertiary",
  keyword: "color.accent.text",
  type: { light: "color.wine.600", dark: "color.wine.300" },
  function: "color.status.info.text",
  string: "color.status.success.text",
  constant: "color.status.warning.text",
  invalid: "color.status.danger.text",
};

/**
 * Syntax role to the TextMate scopes it colours. Each scope appears under
 * exactly one role.
 *
 * @example
 * ```ts
 * import { TEXTMATE_SCOPES } from "./syntax.js";
 *
 * TEXTMATE_SCOPES.comment; // ["comment", "punctuation.definition.comment"]
 * ```
 */
export const TEXTMATE_SCOPES: Readonly<Record<SyntaxRole, readonly string[]>> =
  {
    foreground: [
      "source",
      "variable",
      "variable.other",
      "variable.parameter",
      "meta.property-name",
      "support.type.property-name",
      "support.variable",
      "meta.embedded",
    ],
    punctuation: [
      "punctuation",
      "punctuation.separator",
      "punctuation.terminator",
      "punctuation.accessor",
      "punctuation.definition.tag",
      "meta.brace",
      "keyword.operator",
    ],
    comment: ["comment", "punctuation.definition.comment"],
    keyword: [
      "keyword",
      "keyword.control",
      "keyword.operator.new",
      "keyword.operator.expression",
      "keyword.operator.word",
      "storage",
      "storage.type",
      "storage.modifier",
      "entity.name.tag",
      "variable.language",
      "markup.heading",
    ],
    type: [
      "entity.name.type",
      "entity.name.class",
      "entity.name.namespace",
      "entity.other.inherited-class",
      "support.type",
      "support.class",
    ],
    function: [
      "entity.name.function",
      "support.function",
      "entity.other.attribute-name",
    ],
    string: [
      "string",
      "string.regexp",
      "markup.inline.raw",
      "punctuation.definition.string",
    ],
    constant: [
      "constant",
      "constant.numeric",
      "constant.language",
      "constant.character",
      "constant.character.escape",
      "support.constant",
      "variable.other.enummember",
    ],
    invalid: ["invalid", "invalid.deprecated", "invalid.illegal"],
  };

/**
 * VS Code semantic token type to the syntax role that colours it, in ADR 0001
 * row order. `invalid` has no semantic token type.
 *
 * @example
 * ```ts
 * import { SEMANTIC_TOKEN_ROLES } from "./syntax.js";
 *
 * SEMANTIC_TOKEN_ROLES.method; // "function"
 * ```
 */
export const SEMANTIC_TOKEN_ROLES: Readonly<Record<string, SyntaxRole>> = {
  variable: "foreground",
  parameter: "foreground",
  property: "foreground",
  operator: "punctuation",
  comment: "comment",
  keyword: "keyword",
  modifier: "keyword",
  type: "type",
  class: "type",
  interface: "type",
  enum: "type",
  struct: "type",
  typeParameter: "type",
  namespace: "type",
  function: "function",
  method: "function",
  decorator: "function",
  string: "string",
  regexp: "string",
  number: "constant",
  enumMember: "constant",
  macro: "constant",
};

/**
 * Resolves the colour of every syntax role for `variant` from `palette`.
 *
 * @param palette - token id to colour string, see `paletteFromTokens`.
 * @param variant - the theme variant being built.
 * @returns syntax role to colour string, in {@link SYNTAX_ROLE_NAMES} order.
 * @throws Error naming the role and the token id when a role's token is not
 *   an own key of `palette`.
 *
 * @example
 * ```ts
 * import { syntaxColors } from "./syntax.js";
 * import { paletteFromTokens } from "./palette.js";
 *
 * const colors = syntaxColors(
 *   paletteFromTokens(resolver.apply({ theme: "dark" })),
 *   "dark",
 * );
 * colors.type; // the dark theme's color.wine.300
 * ```
 */
export function syntaxColors(
  palette: Palette,
  variant: ThemeVariant,
): Readonly<Record<SyntaxRole, string>> {
  const colors: Partial<Record<SyntaxRole, string>> = {};
  for (const role of SYNTAX_ROLE_NAMES) {
    const token = SYNTAX_ROLE_TOKENS[role];
    const tokenId = typeof token === "string" ? token : token[variant];
    const value = Object.hasOwn(palette, tokenId)
      ? palette[tokenId]
      : undefined;
    if (value === undefined) {
      throw new Error(
        `syntax role ${role} maps to token ${tokenId}, which is not in the palette`,
      );
    }
    colors[role] = value;
  }
  return colors as Record<SyntaxRole, string>;
}
