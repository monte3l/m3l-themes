/** Types for `iterm2-colors.mjs`, so the tests can import it from TypeScript. */

/** Parses a preset into iTerm2 key to opaque lowercase `#rrggbb`; throws on a malformed entry. */
export declare function parseItermColors(plist: string): Record<string, string>;
