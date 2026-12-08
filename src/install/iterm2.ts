/**
 * iTerm2: writes one Dynamic Profile holding the m3l colours.
 */
import { join } from "node:path";

import {
  readAsset,
  readOptional,
  type InstallPlan,
  type Variant,
} from "./apply.js";
import { InstallError } from "./errors.js";
import type { InstallContext } from "./cli.js";

/** Fixed for every variant, so switching variants updates one profile. */
const PROFILE_GUID = "9b1f6c3e-4a2d-4f8b-9e57-0c3a1d6e8b42";
const SEPARATE_COLOURS_KEY = "Use Separate Colors for Light and Dark Mode";
/** A top-level `<key>…</key><dict>…</dict>` pair; colour dicts never nest. */
const COLOUR_ENTRY = /<key>([^<]*)<\/key>\s*(<dict>[\s\S]*?<\/dict>)/g;

/** A parsed `.itermcolors` preset. */
interface Preset {
  /** Everything before `<plist`: the XML declaration and DOCTYPE. */
  readonly header: string;
  /** Colour key and its raw `<dict>…</dict>` body, in file order. */
  readonly colours: readonly (readonly [string, string])[];
}

async function loadPreset(path: string): Promise<Preset> {
  const xml = await readAsset(path);
  const start = xml.indexOf("<plist");
  const colours = [...xml.matchAll(COLOUR_ENTRY)].map(
    (m) => [String(m[1]), String(m[2])] as const,
  );
  if (start === -1 || colours.length === 0) {
    throw new InstallError(`theme asset ${path} has no colour entries`);
  }
  return { header: xml.slice(0, start), colours };
}

function colourLines(preset: Preset, suffix: string): string[] {
  return preset.colours.flatMap(([key, body]) => [
    `\t\t\t<key>${key}${suffix}</key>`,
    `\t\t\t${body.replace(/\n/g, "\n\t\t")}`,
  ]);
}

/**
 * Plans the iTerm2 install: one XML Dynamic Profile at
 * `~/Library/Application Support/iTerm2/DynamicProfiles/m3l.plist`. `both`
 * writes the light and dark colours with iTerm2's ` (Light)` / ` (Dark)` key
 * suffixes and turns on separate colours; a single variant writes that
 * preset's colours unsuffixed. Never touches iTerm2's preferences plist.
 *
 * @param ctx - The install context.
 * @param variant - Which colours the profile holds.
 * @returns the plan, with a `next:` hint to make the profile the default.
 * @throws {@link InstallError} on a platform other than macOS, or when a
 * preset cannot be read or has no colour entries.
 *
 * @example
 * ```ts
 * import { planIterm2 } from "./iterm2.js";
 *
 * const plan = await planIterm2(ctx, "dark");
 * ```
 */
export async function planIterm2(
  ctx: InstallContext,
  variant: Variant,
): Promise<InstallPlan> {
  if (ctx.platform !== "darwin") {
    throw new InstallError("iTerm2 install supports macOS only");
  }
  const preset = (name: string): Promise<Preset> =>
    loadPreset(join(ctx.assetsDir, "iterm2", `${name}.itermcolors`));
  let name: string;
  let header: string;
  let colours: string[];
  if (variant === "both") {
    const light = await preset("m3l-light");
    const dark = await preset("m3l-dark");
    name = "M3L";
    header = light.header;
    colours = [
      ...colourLines(light, " (Light)"),
      ...colourLines(dark, " (Dark)"),
    ];
  } else {
    const one = await preset(`m3l-${variant}`);
    name = variant === "light" ? "M3L Light" : "M3L Dark";
    header = one.header;
    colours = colourLines(one, "");
  }
  const after = [
    `${header}<plist version="1.0">`,
    "<dict>",
    "\t<key>Profiles</key>",
    "\t<array>",
    "\t\t<dict>",
    "\t\t\t<key>Name</key>",
    `\t\t\t<string>${name}</string>`,
    "\t\t\t<key>Guid</key>",
    `\t\t\t<string>${PROFILE_GUID}</string>`,
    `\t\t\t<key>${SEPARATE_COLOURS_KEY}</key>`,
    `\t\t\t<${variant === "both" ? "true" : "false"}/>`,
    ...colours,
    "\t\t</dict>",
    "\t</array>",
    "</dict>",
    "</plist>",
  ].join("\n");
  const iterm = join(ctx.home, "Library", "Application Support", "iTerm2");
  const path = join(iterm, "DynamicProfiles", "m3l.plist");
  return {
    actions: [
      {
        path,
        before: await readOptional(path),
        after,
        // iTerm2 loads every file in DynamicProfiles, so backups live outside.
        backupDir: join(iterm, "m3l-backups"),
      },
    ],
    next: `next: in iTerm2, open Settings > Profiles, select "${name}", then Other Actions > Set as Default.`,
  };
}
