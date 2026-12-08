import {
  WORKBENCH_COLORS,
  type TokenSource,
  type WorkbenchColor,
} from "../../src/vscode/workbench-colors.js";

/** Every token id a token source can read, across both variants. */
export function tokensOfSource(source: TokenSource): string[] {
  if (typeof source === "string") return [source];
  if ("mix" in source) return source.mix.flatMap(tokensOfSource);
  return [...tokensOfSource(source.light), ...tokensOfSource(source.dark)];
}

/** Every token id a workbench colour entry can read. */
export function tokensOfEntry(entry: WorkbenchColor): string[] {
  return typeof entry === "string" ? [entry] : tokensOfSource(entry.token);
}

/** Every token id reachable from WORKBENCH_COLORS, each once. */
export function allReachableTokens(): string[] {
  return [...new Set(Object.values(WORKBENCH_COLORS).flatMap(tokensOfEntry))];
}
