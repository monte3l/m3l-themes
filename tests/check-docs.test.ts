import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { checkDocs } from "../bin/check-docs.mjs";

describe("checkDocs", () => {
  let root = "";

  const put = async (file: string, text: string): Promise<void> => {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text);
  };

  const putDesign = async (): Promise<void> => {
    const body = "alpha\n";
    const hex = createHash("sha256").update(body).digest("hex");
    await put("design/source/a.txt", body);
    await put("design/SHA256SUMS", `${hex}  source/a.txt\n`);
  };

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), "m3l-check-docs-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  test("returns no problem for a clean root", async () => {
    await put("bin/doc-parity.mjs", "export default () => [];\n");
    await putDesign();
    await expect(checkDocs({ root })).resolves.toEqual([]);
  });

  test("reports a changed design file", async () => {
    await put("bin/doc-parity.mjs", "export default () => [];\n");
    await putDesign();
    await put("design/source/a.txt", "alphb\n");
    await expect(checkDocs({ root })).resolves.toEqual([
      "design: source/a.txt does not match SHA256SUMS (hand-edited? re-sync with sync-design.sh)",
    ]);
  });

  test("prefixes a parity message with its module", async () => {
    await put("bin/doc-parity.mjs", 'export default () => ["drift"];\n');
    await expect(checkDocs({ root })).resolves.toEqual([
      "bin/doc-parity.mjs: drift",
    ]);
  });

  test("skips the design check without design/SHA256SUMS", async () => {
    await put("bin/doc-parity.mjs", "export default () => [];\n");
    await put("design/source/a.txt", "unlisted\n");
    await expect(checkDocs({ root })).resolves.toEqual([]);
  });
});

describe("import boundary", () => {
  const repo = fileURLToPath(new URL("../", import.meta.url));
  const scanned = [
    "bin",
    "src",
    "tests",
    "tools",
    ".claude/hooks",
    ".claude/skills",
  ];
  const isCode = (file: string): boolean => /\.(mjs|mts|js|ts)$/.test(file);
  // Static, side-effect, dynamic and export-from specifiers.
  const specifiers = /(?:\bfrom\s*|\bimport\s*\(?\s*)(["'`])([^"'`\n]*)\1/g;
  // Split so that this file never names the folder in one piece.
  const vendored = ["docs", "kit"].join("-");

  const codeFiles = async (): Promise<string[]> => {
    const rootEntries = await readdir(repo, { withFileTypes: true });
    const files = rootEntries
      .filter((entry) => entry.isFile() && isCode(entry.name))
      .map((entry) => entry.name);
    for (const dir of scanned) {
      const entries = await readdir(path.join(repo, dir), {
        recursive: true,
        withFileTypes: true,
      });
      for (const entry of entries) {
        const file = path.relative(
          repo,
          path.join(entry.parentPath, entry.name),
        );
        if (entry.isFile() && isCode(file) && !file.includes("node_modules")) {
          files.push(file.split(path.sep).join("/"));
        }
      }
    }
    return files;
  };

  test(`no code file imports from the vendored ${vendored}`, async () => {
    const files = await codeFiles();
    expect(files).toContain("bin/check-docs.mjs");
    const offenders: string[] = [];
    for (const file of files) {
      const text = await readFile(path.join(repo, file), "utf8");
      for (const match of text.matchAll(specifiers)) {
        if (match[2]?.includes(vendored)) {
          offenders.push(`${file}: ${match[2]}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
