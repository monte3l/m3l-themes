import { afterEach, describe, expect, it, vi } from "vitest";
import { allReachableTokens } from "./helpers/workbench-tokens.js";

describe("buildWindowsTerminalScheme with an incomplete WORKBENCH_COLORS", () => {
  afterEach(() => {
    vi.doUnmock("../src/vscode/workbench-colors.js");
    vi.resetModules();
  });

  it("throws naming the property and the key when a workbench key is missing", async () => {
    vi.resetModules();
    vi.doMock(
      "../src/vscode/workbench-colors.js",
      async (importOriginal: () => Promise<Record<string, unknown>>) => {
        const original = await importOriginal();
        const { ["terminal.ansiRed"]: _omitted, ...rest } = original[
          "WORKBENCH_COLORS"
        ] as Record<string, unknown>;
        return { ...original, WORKBENCH_COLORS: rest };
      },
    );
    const { buildWindowsTerminalScheme } =
      await import("../src/windows-terminal/scheme.js");
    const palette = Object.fromEntries(
      allReachableTokens().map((id) => [id, "#808080"]),
    );
    expect(() => buildWindowsTerminalScheme(palette, "light")).toThrow(
      /red reads workbench colour terminal\.ansiRed/,
    );
  });
});
