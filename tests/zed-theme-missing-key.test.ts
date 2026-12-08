import { afterEach, describe, expect, it, vi } from "vitest";
import type * as WorkbenchColors from "../src/vscode/workbench-colors.js";
import { allReachableTokens } from "./helpers/workbench-tokens.js";

/** Loads buildZedTheme with `dropped` removed from WORKBENCH_COLORS. */
async function buildWithout(dropped: string) {
  vi.resetModules();
  vi.doMock("../src/vscode/workbench-colors.js", async (importOriginal) => {
    const original = await importOriginal<typeof WorkbenchColors>();
    const { [dropped]: _omitted, ...rest } = original.WORKBENCH_COLORS;
    return { ...original, WORKBENCH_COLORS: rest };
  });
  const { buildZedTheme } = await import("../src/zed/theme.js");
  const palette = Object.fromEntries(
    [
      ...allReachableTokens(),
      "color.status.info.text",
      "color.status.success.text",
      "color.status.warning.text",
      "color.status.danger.text",
      "color.status.info.surface",
      "color.status.success.surface",
      "color.status.warning.surface",
      "color.status.danger.surface",
      "color.wine.600",
      "color.wine.300",
      "color.accent.text",
      "color.text.primary",
      "color.text.secondary",
      "color.text.tertiary",
    ].map((id) => [id, "#808080"]),
  );
  return () => buildZedTheme(palette, "light");
}

describe("buildZedTheme when a workbench key is missing", () => {
  afterEach(() => {
    vi.doUnmock("../src/vscode/workbench-colors.js");
    vi.resetModules();
  });

  it("names the Zed key and the missing workbench key for a style colour", async () => {
    const build = await buildWithout("editor.background");
    expect(build).toThrow(
      "Zed colour editor.background reads workbench colour editor.background, which is not in WORKBENCH_COLORS",
    );
  });

  it("names players.0.cursor for a player colour", async () => {
    const build = await buildWithout("editorCursor.foreground");
    expect(build).toThrow(
      "Zed colour players.0.cursor reads workbench colour editorCursor.foreground, which is not in WORKBENCH_COLORS",
    );
  });
});
