import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { SYNTAX_ROLE_NAMES } from "../src/vscode/syntax.js";
import {
  SYNTAX_HIGHLIGHT_PAIRS,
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

  it("leaves the diff gutter untinted beside changed lines", () => {
    for (const key of [
      "diffEditorGutter.insertedLineBackground",
      "diffEditorGutter.removedLineBackground",
    ]) {
      expect(WORKBENCH_COLORS[key], key).toMatchObject({ alpha: 0 });
    }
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

describe("SYNTAX_HIGHLIGHT_PAIRS", () => {
  const has = (fg: string, bg: readonly string[]): boolean =>
    SYNTAX_HIGHLIGHT_PAIRS.some(
      (p) => p.fg === fg && p.bg.join(" + ") === bg.join(" + "),
    );

  it("checks every role on every highlight the editor foreground is checked on, except the repainted find match", () => {
    const stacks = TEXT_PAIRS.filter(
      ({ fg, bg }) =>
        fg === "editor.foreground" &&
        bg.length > 1 &&
        bg[0] === "editor.background",
    ).map(({ bg }) => bg);
    expect(stacks.length).toBeGreaterThan(40);
    for (const role of SYNTAX_ROLE_NAMES) {
      for (const bg of stacks) {
        const repainted = bg.includes("editor.findMatchHighlightBackground");
        expect(has(`syntax.${role}`, bg), `${role} on ${bg.join(" + ")}`).toBe(
          !repainted,
        );
      }
    }
  });

  it("checks the caret-line highlights over the caret line, and both diff stacks", () => {
    for (const role of SYNTAX_ROLE_NAMES) {
      for (const key of [
        "editor.wordHighlightBackground",
        "editor.wordHighlightStrongBackground",
        "editorBracketMatch.background",
        "editor.focusedStackFrameHighlightBackground",
      ]) {
        expect(
          has(`syntax.${role}`, [
            "editor.background",
            "editor.lineHighlightBackground",
            key,
          ]),
          `${role} on the caret line + ${key}`,
        ).toBe(true);
      }
      for (const side of ["inserted", "removed"]) {
        expect(
          has(`syntax.${role}`, [
            "editor.background",
            `diffEditor.${side}LineBackground`,
            `diffEditor.${side}TextBackground`,
          ]),
          `${role} on the ${side} diff text`,
        ).toBe(true);
      }
    }
  });

  it("never checks a syntax colour on the current find match, which VS Code repaints", () => {
    expect(
      SYNTAX_HIGHLIGHT_PAIRS.filter(({ bg }) =>
        bg.some((key) => key.startsWith("editor.findMatch")),
      ),
    ).toEqual([]);
  });
});
