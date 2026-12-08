/**
 * Windows Terminal: installs the scheme fragment and sets the default
 * profile's `colorScheme` in every settings.json found.
 */
import { join } from "node:path";

import {
  readAsset,
  readOptional,
  splitBom,
  type FileAction,
  type InstallPlan,
  type Variant,
} from "./apply.js";
import { InstallError } from "./errors.js";
import { jsoncToJson } from "./jsonc.js";
import type { InstallContext } from "./cli.js";

type Scheme = string | { readonly light: string; readonly dark: string };
type JsonObject = Record<string, unknown>;

const NO_SETTINGS_HINT =
  'next: open Windows Terminal once so it creates settings.json, then run this again (or pick "M3L Light"/"M3L Dark" in Settings > Profiles > Defaults > Appearance).';

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function own(object: JsonObject, key: string): unknown {
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

function sameScheme(current: unknown, wanted: Scheme): boolean {
  if (typeof wanted === "string") return current === wanted;
  return (
    isObject(current) &&
    Object.keys(current).length === 2 &&
    own(current, "light") === wanted.light &&
    own(current, "dark") === wanted.dark
  );
}

/** Returns `parent[key]`, creating `{}` there when it is missing. */
function objectAt(parent: JsonObject, key: string, path: string): JsonObject {
  const value = own(parent, key);
  if (value === undefined) {
    const created: JsonObject = {};
    parent[key] = created;
    return created;
  }
  if (!isObject(value)) {
    throw new InstallError(`cannot update ${path}: "${key}" is not an object`);
  }
  return value;
}

function parseSettings(
  path: string,
  text: string,
): {
  settings: JsonObject;
  hadComments: boolean;
} {
  const { json, hadComments } = jsoncToJson(splitBom(text).body);
  let settings: unknown;
  try {
    settings = JSON.parse(json);
  } catch {
    // The SyntaxError is not chained: its message quotes the file's content,
    // which may be private. The path is enough to find the problem.
    throw new InstallError(
      `cannot parse ${path}: not valid JSON with comments`,
    );
  }
  if (!isObject(settings)) {
    throw new InstallError(`cannot update ${path}: it is not a JSON object`);
  }
  return { settings, hadComments };
}

function planSettings(
  path: string,
  text: string,
  scheme: Scheme,
  stderr: (line: string) => void,
): FileAction | undefined {
  const { settings, hadComments } = parseSettings(path, text);
  if (Array.isArray(own(settings, "profiles"))) {
    stderr(`skipped ${path} (profiles is a list; set colorScheme by hand)`);
    return undefined;
  }
  const original = JSON.stringify(settings);
  const profiles = objectAt(settings, "profiles", path);
  const defaults = objectAt(profiles, "defaults", path);
  if (!sameScheme(own(defaults, "colorScheme"), scheme)) {
    defaults["colorScheme"] = scheme;
  }
  const list = own(profiles, "list");
  if (Array.isArray(list)) {
    for (const profile of list as unknown[]) {
      if (isObject(profile) && Object.hasOwn(profile, "colorScheme")) {
        const name = own(profile, "name");
        stderr(
          `note: profile "${typeof name === "string" ? name : "(unnamed)"}" sets its own colorScheme, which overrides the default`,
        );
      }
    }
  }
  if (JSON.stringify(settings) === original) {
    return { path, before: text, after: text };
  }
  const json = `${JSON.stringify(settings, null, 4)}\n`;
  return {
    path,
    before: text,
    after: `${splitBom(text).bom}${text.includes("\r\n") ? json.replace(/\n/g, "\r\n") : json}`,
    ...(hadComments ? { dropsComments: true } : {}),
  };
}

/**
 * Plans the Windows Terminal install: the scheme fragment (both schemes,
 * whatever the variant) in the user-scope `Fragments/m3l-themes` folder under
 * `LOCALAPPDATA`, and `profiles.defaults.colorScheme` in
 * each existing settings.json (stable, preview, unpackaged). A settings file
 * whose `profiles` is a list is skipped with a stderr line. Profiles that set
 * their own `colorScheme` get a stderr note each.
 *
 * @param ctx - The install context.
 * @param variant - Which scheme becomes the default.
 * @returns the plan, with a `next:` hint when no settings.json exists.
 * @throws {@link InstallError} on a platform other than Windows, when
 * `LOCALAPPDATA` is unset, or when a settings.json cannot be read or parsed.
 *
 * @example
 * ```ts
 * import { planWindowsTerminal } from "./windows-terminal.js";
 *
 * const plan = await planWindowsTerminal(ctx, "both");
 * ```
 */
export async function planWindowsTerminal(
  ctx: InstallContext,
  variant: Variant,
): Promise<InstallPlan> {
  if (ctx.platform !== "win32") {
    throw new InstallError("Windows Terminal install supports Windows only");
  }
  const local = ctx.env["LOCALAPPDATA"];
  if (local === undefined || local === "") {
    throw new InstallError("LOCALAPPDATA is not set");
  }
  const fragment = join(
    local,
    "Microsoft",
    "Windows Terminal",
    "Fragments",
    "m3l-themes",
    "m3l.json",
  );
  const actions: FileAction[] = [
    {
      path: fragment,
      before: await readOptional(fragment),
      after: await readAsset(
        join(ctx.assetsDir, "windows-terminal", "m3l.json"),
      ),
    },
  ];
  const scheme: Scheme =
    variant === "both"
      ? { light: "M3L Light", dark: "M3L Dark" }
      : variant === "light"
        ? "M3L Light"
        : "M3L Dark";
  const settingsPaths = [
    join(
      local,
      "Packages",
      "Microsoft.WindowsTerminal_8wekyb3d8bbwe",
      "LocalState",
      "settings.json",
    ),
    join(
      local,
      "Packages",
      "Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe",
      "LocalState",
      "settings.json",
    ),
    join(local, "Microsoft", "Windows Terminal", "settings.json"),
  ];
  let found = 0;
  for (const path of settingsPaths) {
    const text = await readOptional(path);
    if (text === undefined) continue;
    found++;
    const action = planSettings(path, text, scheme, ctx.stderr);
    if (action !== undefined) actions.push(action);
  }
  return found === 0 ? { actions, next: NO_SETTINGS_HINT } : { actions };
}
