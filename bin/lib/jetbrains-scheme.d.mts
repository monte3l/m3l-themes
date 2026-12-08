/** Types for `jetbrains-scheme.mjs`, so the tests can import it from TypeScript. */

/** Parses a scheme into flat key to opaque lowercase `#rrggbb`; throws on a malformed value. */
export declare function parseIcls(xml: string): Record<string, string>;
