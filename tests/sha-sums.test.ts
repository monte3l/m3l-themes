import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { shaSumsProblems } from "../bin/lib/sha-sums.mjs";

const FILES = {
  "tokens.css": ":root {}\n",
  "source/a.txt": "alpha\n",
  "source/nested/b.txt": "beta\n",
};

const digest = (text: string): string =>
  createHash("sha256").update(text).digest("hex");

const sumsText = (files: Record<string, string>): string =>
  Object.entries(files)
    .map(([file, text]) => `${digest(text)}  ${file}\n`)
    .join("");

describe("shaSumsProblems", () => {
  let dir = "";

  const put = async (file: string, text: string): Promise<void> => {
    const target = path.join(dir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text);
  };

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "m3l-sha-sums-"));
    for (const [file, text] of Object.entries(FILES)) await put(file, text);
    await put("SHA256SUMS", sumsText(FILES));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  test("accepts a clean copy", async () => {
    await expect(shaSumsProblems(dir)).resolves.toEqual([]);
  });

  test("reports a source file with one changed byte", async () => {
    await put("source/a.txt", "alphb\n");
    await expect(shaSumsProblems(dir)).resolves.toEqual([
      "design: source/a.txt does not match SHA256SUMS (hand-edited? re-sync with sync-design.sh)",
    ]);
  });

  test("reports a listed file that is missing", async () => {
    await rm(path.join(dir, "tokens.css"));
    await expect(shaSumsProblems(dir)).resolves.toEqual([
      "design: SHA256SUMS lists tokens.css, which does not exist",
    ]);
  });

  test("reports an unlisted file in a nested source folder", async () => {
    await put("source/nested/deeper/c.txt", "gamma\n");
    await expect(shaSumsProblems(dir)).resolves.toEqual([
      "design: source/nested/deeper/c.txt is not listed in SHA256SUMS",
    ]);
  });

  test("reports a missing source folder", async () => {
    await rm(path.join(dir, "source"), { recursive: true });
    await put("SHA256SUMS", sumsText({ "tokens.css": FILES["tokens.css"] }));
    await expect(shaSumsProblems(dir)).resolves.toEqual([
      "design: source/ is missing",
    ]);
  });

  test("reports a missing SHA256SUMS as unreadable", async () => {
    await rm(path.join(dir, "SHA256SUMS"));
    const problems = await shaSumsProblems(dir);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^design: cannot read SHA256SUMS: /);
  });

  test("reports a malformed line, quoting at most 80 characters", async () => {
    const line = `nonsense ${"x".repeat(100)}`;
    await put("SHA256SUMS", `${sumsText(FILES)}${line}\n`);
    await expect(shaSumsProblems(dir)).resolves.toEqual([
      `design: cannot read SHA256SUMS: SHA256SUMS: cannot parse line "${line.slice(0, 80)}"`,
    ]);
  });

  test("accepts uppercase digests and the binary marker", async () => {
    const text = Object.entries(FILES)
      .map(([file, body]) => `${digest(body).toUpperCase()} *${file}\n`)
      .join("");
    await put("SHA256SUMS", text);
    await expect(shaSumsProblems(dir)).resolves.toEqual([]);
  });
});
