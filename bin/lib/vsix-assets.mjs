/**
 * The brand files that the VS Code extension ships (tracker: M3L-224).
 *
 * The icon is the MONTE3L app icon from the vendored m3l-design copy, not a
 * copy kept in this repository, so a re-sync of `design/` updates it.
 * `bin/package-vsix.mjs` stages both files, and a test checks that the
 * icon is a PNG large enough for the Marketplace.
 */

/** The app icon in `design/`: the two peaks on the wine ground, 512 x 512. */
export const ICON_SOURCE = "design/source/brand/favicon/icon-512.png";

/**
 * The brand licence notice. The logo is not MIT, and the notice says to keep
 * it with every copy, so it ships next to the icon.
 */
export const BRAND_LICENSE_SOURCE = "design/source/brand/LICENSE.md";

/**
 * The notice's name in the extension. vsce takes a file named `LICENSE`,
 * `LICENSE.md` or `LICENSE.txt` as the extension's licence, so this name
 * must not match that pattern.
 */
export const BRAND_LICENSE_NAME = "BRAND-LICENSE.md";

/** The smallest icon side, in pixels, that the extension manifest reference accepts. */
export const MIN_ICON_SIZE = 128;

/**
 * Reads the width and height from a PNG file's IHDR chunk.
 *
 * @param {Uint8Array} bytes - the whole file.
 * @returns {{ width: number, height: number }}
 * @throws {TypeError} when the bytes do not start with a PNG signature and an IHDR chunk.
 */
export function pngSize(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || signature.some((byte, i) => bytes[i] !== byte)) {
    throw new TypeError("not a PNG file: the signature is missing");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunkType = String.fromCharCode(...bytes.subarray(12, 16));
  if (chunkType !== "IHDR") {
    throw new TypeError("not a PNG file: the first chunk is not IHDR");
  }
  return { width: view.getUint32(16), height: view.getUint32(20) };
}
