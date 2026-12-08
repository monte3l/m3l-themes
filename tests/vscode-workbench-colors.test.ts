import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  TEXT_PAIRS,
  WORKBENCH_COLORS,
} from "../src/vscode/workbench-colors.js";

const colorKeysFile = new URL("../vscode/color-keys.json", import.meta.url);

describe("WORKBENCH_COLORS", () => {
  it("covers exactly the keys in vscode/color-keys.json", async () => {
    const { keys } = JSON.parse(await readFile(colorKeysFile, "utf8")) as {
      keys: string[];
    };
    const table = new Set(Object.keys(WORKBENCH_COLORS));
    const reference = new Set(keys);
    const missing = keys.filter((key) => !table.has(key)).sort();
    const extra = [...table].filter((key) => !reference.has(key)).sort();

    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });
});

describe("TEXT_PAIRS", () => {
  it("names only WORKBENCH_COLORS keys, one fg and a non-empty bg stack", () => {
    expect(TEXT_PAIRS.length).toBeGreaterThan(0);
    const unknown: string[] = [];
    for (const pair of TEXT_PAIRS) {
      expect(pair.bg.length).toBeGreaterThan(0);
      for (const key of [pair.fg, ...pair.bg]) {
        if (!Object.hasOwn(WORKBENCH_COLORS, key)) unknown.push(key);
      }
    }
    expect(unknown).toEqual([]);
  });
});
