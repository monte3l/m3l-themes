/**
 * Which files get which file-kind glyph in the file icon theme (decision
 * 0006, tracker: M3L-58).
 */

/**
 * The associations of one file kind. VS Code picks a file name over a file
 * extension over a language ID, and compares all three without case.
 *
 * @example
 * ```ts
 * import type { FileKindMatch } from "./file-kinds.js";
 *
 * const lock: FileKindMatch = {
 *   languageIds: [],
 *   fileExtensions: ["lock"],
 *   fileNames: ["pnpm-lock.yaml"],
 * };
 * ```
 */
export interface FileKindMatch {
  /** Language IDs, which cover every extension a language contributes. */
  readonly languageIds: readonly string[];
  /** Extensions without the dot; a two-part one such as `test.ts` is allowed. */
  readonly fileExtensions: readonly string[];
  /** Whole file names, lowercase, such as lock files and dotfiles. */
  readonly fileNames: readonly string[];
}

/**
 * The file kinds, keyed by the glyph name in the `kinds` group of
 * `icons.json`. It starts with the languages and files used across the
 * monte3l repositories, and grows by pull request. Anything unmatched shows
 * the plain `file` glyph. Every key is lowercase, and no key appears under
 * two kinds.
 *
 * @example
 * ```ts
 * import { FILE_KINDS } from "./file-kinds.js";
 *
 * FILE_KINDS["file-test"].fileExtensions.includes("test.ts"); // true
 * ```
 */
export const FILE_KINDS: Readonly<Record<string, FileKindMatch>> = {
  "file-code": {
    languageIds: [
      "bat",
      "c",
      "clojure",
      "coffeescript",
      "cpp",
      "csharp",
      "cuda-cpp",
      "dart",
      "fsharp",
      "go",
      "groovy",
      "java",
      "javascript",
      "javascriptreact",
      "julia",
      "lua",
      "objective-c",
      "objective-cpp",
      "perl",
      "php",
      "powershell",
      "python",
      "r",
      "ruby",
      "rust",
      "shellscript",
      "swift",
      "typescript",
      "typescriptreact",
      "vb",
    ],
    fileExtensions: ["kt", "kts", "zig"],
    fileNames: [],
  },
  "file-markup": {
    languageIds: [
      "css",
      "handlebars",
      "html",
      "jade",
      "less",
      "razor",
      "scss",
      "xml",
      "xsl",
    ],
    fileExtensions: ["astro", "svelte", "vue"],
    fileNames: [],
  },
  "file-data": {
    languageIds: ["json", "jsonc", "jsonl", "sql"],
    fileExtensions: ["csv", "parquet", "tsv"],
    fileNames: [],
  },
  "file-docs": {
    languageIds: ["latex", "markdown", "plaintext", "restructuredtext"],
    fileExtensions: ["adoc", "mdx", "pdf"],
    fileNames: ["copying", "licence", "license", "notice"],
  },
  "file-image": {
    languageIds: [],
    fileExtensions: [
      "avif",
      "bmp",
      "gif",
      "ico",
      "jpeg",
      "jpg",
      "png",
      "svg",
      "tif",
      "tiff",
      "webp",
    ],
    fileNames: [],
  },
  "file-config": {
    languageIds: [
      "dockercompose",
      "dockerfile",
      "ignore",
      "ini",
      "makefile",
      "properties",
      "yaml",
    ],
    fileExtensions: [
      "config.cjs",
      "config.js",
      "config.mjs",
      "config.mts",
      "config.ts",
      "env",
      "toml",
    ],
    fileNames: [
      ".editorconfig",
      ".gitattributes",
      ".node-version",
      ".npmrc",
      ".nvmrc",
      ".prettierrc",
      "jsconfig.json",
      "package.json",
      "tsconfig.json",
    ],
  },
  "file-lock": {
    languageIds: [],
    fileExtensions: ["lock", "lockb"],
    fileNames: ["package-lock.json", "pnpm-lock.yaml"],
  },
  "file-test": {
    languageIds: [],
    fileExtensions: [
      "spec.js",
      "spec.jsx",
      "spec.mjs",
      "spec.mts",
      "spec.ts",
      "spec.tsx",
      "test.js",
      "test.jsx",
      "test.mjs",
      "test.mts",
      "test.ts",
      "test.tsx",
    ],
    fileNames: [],
  },
  "file-archive": {
    languageIds: [],
    fileExtensions: [
      "7z",
      "bz2",
      "gz",
      "jar",
      "rar",
      "tar",
      "tgz",
      "vsix",
      "xz",
      "zip",
      "zst",
    ],
    fileNames: [],
  },
};
