import { describe, expect, test } from "vitest";

import {
  assertSameSet,
  codeSpans,
  section,
  tableColumn,
} from "../bin/lib/parity.mjs";

const doc = (...lines: string[]): string => lines.join("\n");

describe("section", () => {
  test("keeps nested deeper headings and stops at the same level", () => {
    const markdown = doc("# T", "## A", "a", "### B", "b", "## C", "c");
    expect(section(markdown, "A")).toBe(doc("a", "### B", "b"));
  });

  test("stops at a higher-level heading", () => {
    const markdown = doc("## A", "a", "# Z", "z");
    expect(section(markdown, "A")).toBe("a");
  });

  test("runs to the end of the text when no heading follows", () => {
    expect(section(doc("## A", "a", "b"), "A")).toBe(doc("a", "b"));
  });

  test("matches a heading written with closing hashes", () => {
    expect(section(doc("## A ##", "a"), "A")).toBe("a");
  });

  test.each(["```", "~~~"])(
    "ignores headings inside a %s fence",
    (fenceMark) => {
      const body = doc(fenceMark, "## not a heading", fenceMark, "after");
      expect(section(doc("## A", body, "## B", "b"), "A")).toBe(body);
    },
  );

  test("does not find a heading that only exists inside a fence", () => {
    expect(section(doc("```", "## A", "```"), "A")).toBeNull();
  });

  test("returns null when the heading is missing", () => {
    expect(section(doc("## A", "a"), "B")).toBeNull();
  });
});

describe("tableColumn", () => {
  const table = doc(
    "intro",
    "| Name | Value |",
    "| --- | --- |",
    "| a | 1 |",
    "| b |",
    "",
    "| Name | Value |",
    "| --- | --- |",
    "| z | 9 |",
  );

  test("reads a column by header text", () => {
    expect(tableColumn(table, "Name")).toEqual(["a", "b"]);
  });

  test("reads a column by index, with an empty string for a short row", () => {
    expect(tableColumn(table, 1)).toEqual(["1", ""]);
  });

  test("returns nothing for an unknown header", () => {
    expect(tableColumn(table, "Missing")).toEqual([]);
  });

  test("returns nothing when there is no table", () => {
    expect(tableColumn("just text", 0)).toEqual([]);
  });

  test("stops at the end of the first table", () => {
    expect(tableColumn(table, 0)).toEqual(["a", "b"]);
  });
});

describe("codeSpans", () => {
  test("returns the contents of every inline code span in order", () => {
    expect(codeSpans("use `--a` or `--b <x>`")).toEqual(["--a", "--b <x>"]);
  });

  test("ignores empty spans and spans broken across lines", () => {
    expect(codeSpans("``")).toEqual([]);
    expect(codeSpans("`a\nb`")).toEqual([]);
  });
});

describe("assertSameSet", () => {
  test("accepts equal sets in another order with repeats", () => {
    expect(assertSameSet("L", ["b", "a", "a"], new Set(["a", "b"]))).toEqual(
      [],
    );
  });

  test("reports values the docs lack", () => {
    expect(assertSameSet("L", ["a"], ["a", "b", "c"])).toEqual([
      "L: in code, not in the docs: b, c",
    ]);
  });

  test("reports values the code lacks", () => {
    expect(assertSameSet("L", ["a", "b", "c"], ["a"])).toEqual([
      "L: in the docs, not in code: b, c",
    ]);
  });

  test("reports both directions, code-only first", () => {
    expect(assertSameSet("L", ["d"], ["c"])).toEqual([
      "L: in code, not in the docs: c",
      "L: in the docs, not in code: d",
    ]);
  });
});
