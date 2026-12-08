/** Types for `vsix-assets.mjs`, so the tests can import it from TypeScript. */

/** The app icon in `design/`, relative to the repository root. */
export declare const ICON_SOURCE: string;
/** The brand licence notice in `design/`, relative to the repository root. */
export declare const BRAND_LICENSE_SOURCE: string;
/** The notice's file name in the extension. */
export declare const BRAND_LICENSE_NAME: string;
/** The smallest icon side, in pixels, that the extension manifest reference accepts. */
export declare const MIN_ICON_SIZE: number;
/** Reads a PNG's width and height from its IHDR chunk; throws a TypeError on anything else. */
export declare function pngSize(bytes: Uint8Array): {
  width: number;
  height: number;
};
