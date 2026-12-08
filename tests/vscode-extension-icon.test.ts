import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import {
  BRAND_LICENSE_NAME,
  BRAND_LICENSE_SOURCE,
  ICON_SOURCE,
  MIN_ICON_SIZE,
  pngSize,
} from "../bin/lib/vsix-assets.mjs";

// The extension's icon and brand licence (tracker: M3L-224). Reads the
// vendored m3l-design copy (design/) and vscode/extension.json read-only;
// nothing is written.

const repoRoot = new URL("../", import.meta.url);
const tokensCss = new URL("design/tokens.css", repoRoot);
const extensionManifest = new URL("vscode/extension.json", repoRoot);

/** The selector line that opens the dark theme's block in design/tokens.css. */
const DARK_BLOCK_OPENER = '[data-theme="dark"] {';

/** The licence-file pattern vsce uses to find an extension's licence. */
const VSCE_LICENSE_PATTERN = /^licen[cs]e(\.(md|txt))?$/i;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** The first 24 bytes of a PNG: signature, then a chunk header and width/height. */
function pngHeader(
  width: number,
  height: number,
  chunkType = "IHDR",
): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set(PNG_SIGNATURE, 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set(
    [...chunkType].map((c) => c.charCodeAt(0)),
    12,
  );
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

interface Manifest {
  icon?: unknown;
  files?: unknown;
  galleryBanner?: { color?: unknown; theme?: unknown };
}

let manifest: Manifest;
let css: string;

beforeAll(async () => {
  manifest = JSON.parse(await readFile(extensionManifest, "utf8")) as Manifest;
  css = await readFile(tokensCss, "utf8");
});

/** The value of `property` declared directly in the block opened by `opener`. */
function cssBlockValue(opener: string, property: string): string | undefined {
  const allLines = css.split("\n");
  const start = allLines.findIndex((line) => line === opener);
  if (start === -1) throw new Error(`no line ${opener} in design/tokens.css`);
  const lines = allLines.slice(start + 1);
  const end = lines.findIndex((line) => line.startsWith("}"));
  for (const line of lines.slice(0, end)) {
    const match = /^\s*(--[\w-]+):\s*([^;]+);/.exec(line);
    if (match?.[1] === property) return match[2]?.trim();
  }
  return undefined;
}

describe("pngSize", () => {
  it("reads the width and height from the IHDR chunk", () => {
    expect(pngSize(pngHeader(300, 200))).toEqual({ width: 300, height: 200 });
  });

  it("throws a TypeError for bytes without the PNG signature", () => {
    const bytes = pngHeader(300, 200);
    bytes[1] = 0x00;
    expect(() => pngSize(bytes)).toThrowError(TypeError);
  });

  it("throws a TypeError for input shorter than the IHDR width and height", () => {
    expect(() => pngSize(pngHeader(300, 200).subarray(0, 23))).toThrowError(
      TypeError,
    );
    expect(() => pngSize(new Uint8Array(PNG_SIGNATURE))).toThrowError(
      TypeError,
    );
  });

  it("throws a TypeError when the first chunk is not IHDR", () => {
    expect(() => pngSize(pngHeader(300, 200, "IDAT"))).toThrowError(TypeError);
  });
});

describe("the vendored icon", () => {
  it(`is a square PNG at least ${String(MIN_ICON_SIZE)} pixels on each side`, async () => {
    const bytes = await readFile(new URL(ICON_SOURCE, repoRoot));
    const { width, height } = pngSize(bytes);
    expect(width).toBeGreaterThanOrEqual(MIN_ICON_SIZE);
    expect(height).toBeGreaterThanOrEqual(MIN_ICON_SIZE);
    expect(width).toBe(height);
  });
});

describe("the extension manifest", () => {
  it("names a .png icon that the files list ships", () => {
    expect(manifest.icon).toMatch(/^[^/\\]+\.png$/);
    expect(manifest.files).toContain(manifest.icon);
  });

  it("ships the brand licence under a name vsce does not take as the licence", () => {
    expect(manifest.files).toContain(BRAND_LICENSE_NAME);
    expect(BRAND_LICENSE_NAME).not.toMatch(VSCE_LICENSE_PATTERN);
  });

  it("stages the brand licence from a file that exists", async () => {
    const notice = await readFile(
      new URL(BRAND_LICENSE_SOURCE, repoRoot),
      "utf8",
    );
    expect(notice.trim()).not.toBe("");
  });

  it("uses a dark gallery banner in the dark theme's default surface colour", () => {
    const surface = cssBlockValue(DARK_BLOCK_OPENER, "--color-surface-default");
    expect(surface).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.galleryBanner?.theme).toBe("dark");
    expect(String(manifest.galleryBanner?.color).toLowerCase()).toBe(
      surface?.toLowerCase(),
    );
  });
});
