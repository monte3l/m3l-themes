import { chmod, lstat, mkdir, readlink, stat, symlink } from "node:fs/promises";
import { join } from "node:path";

import { afterEach, describe, expect, test } from "vitest";

import { run } from "../src/install/cli.js";
import {
  makeSandbox,
  readAsset,
  STAMP,
  type Sandbox,
} from "./helpers/install-sandbox.js";

let sb: Sandbox | undefined;
afterEach(async () => {
  await sb?.cleanup();
  sb = undefined;
});

const GUID = "9b1f6c3e-4a2d-4f8b-9e57-0c3a1d6e8b42";
const SEPARATE = "Use Separate Colors for Light and Dark Mode";
const PRESET_COLOURS = 24;

const tight = (xml: string): string => xml.replace(/>\s+</g, "><");

/** Top-level `<key>X Color...</key><dict>...</dict>` entries of a tightened plist. */
function colourEntries(xml: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of tight(xml).matchAll(
    /<key>([^<]* Color(?: \((?:Light|Dark)\))?)<\/key>(<dict>.*?<\/dict>)/g,
  )) {
    out.set(m[1] as string, m[2] as string);
  }
  return out;
}

const backupsDir = (s: Sandbox): string =>
  join(s.home, "Library", "Application Support", "iTerm2", "m3l-backups");

const profilePath = (s: Sandbox): string =>
  join(
    s.home,
    "Library",
    "Application Support",
    "iTerm2",
    "DynamicProfiles",
    "m3l.plist",
  );

describe("iterm2 dynamic profile", () => {
  test("--both writes one profile with suffixed light and dark colours", async () => {
    sb = await makeSandbox("darwin");
    expect(await run(["install", "iterm2", "--both"], sb.ctx())).toBe(0);
    const xml = await sb.read(profilePath(sb));
    const flat = tight(xml);
    const light = await readAsset("iterm2", "m3l-light.itermcolors");
    const dark = await readAsset("iterm2", "m3l-dark.itermcolors");
    const lightColours = colourEntries(light);
    const darkColours = colourEntries(dark);
    expect(lightColours.size).toBe(PRESET_COLOURS);
    expect(darkColours.size).toBe(PRESET_COLOURS);

    const lines = light.split("\n");
    expect(xml.startsWith(`${lines[0]}\n${lines[1]}\n`)).toBe(true);
    expect(flat).toContain(
      '<plist version="1.0"><dict><key>Profiles</key><array><dict>',
    );
    expect(flat).toContain("<key>Name</key><string>M3L</string>");
    expect(flat).toContain(`<key>Guid</key><string>${GUID}</string>`);
    expect(flat).toContain(`<key>${SEPARATE}</key><true/>`);

    const got = colourEntries(xml);
    expect(got.size).toBe(PRESET_COLOURS * 2);
    for (const [key, body] of lightColours)
      expect(got.get(`${key} (Light)`)).toBe(body);
    for (const [key, body] of darkColours)
      expect(got.get(`${key} (Dark)`)).toBe(body);
    expect(
      [...got.keys()].filter(
        (k) => !k.endsWith(" (Light)") && !k.endsWith(" (Dark)"),
      ),
    ).toEqual([]);
    expect(flat.endsWith("</dict></array></dict></plist>")).toBe(true);
  });

  test("default variant is --both", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2"], sb.ctx());
    const flat = tight(await sb.read(profilePath(sb)));
    expect(flat).toContain("<key>Name</key><string>M3L</string>");
    expect(flat).toContain(`<key>${SEPARATE}</key><true/>`);
  });

  test.each([
    ["light", "M3L Light"],
    ["dark", "M3L Dark"],
  ] as const)(
    "--%s writes unsuffixed colours of that preset",
    async (variant, name) => {
      sb = await makeSandbox("darwin");
      expect(await run(["install", "iterm2", `--${variant}`], sb.ctx())).toBe(
        0,
      );
      const xml = await sb.read(profilePath(sb));
      const flat = tight(xml);
      expect(flat).toContain(`<key>Name</key><string>${name}</string>`);
      expect(flat).toContain(`<key>Guid</key><string>${GUID}</string>`);
      expect(flat).toContain(`<key>${SEPARATE}</key><false/>`);
      const preset = colourEntries(
        await readAsset("iterm2", `m3l-${variant}.itermcolors`),
      );
      const got = colourEntries(xml);
      expect(got.size).toBe(PRESET_COLOURS);
      expect(got).toEqual(preset);
      expect(flat).not.toContain("(Light)");
      expect(flat).not.toContain("(Dark)");
    },
  );

  test("prints created line then the next: hint", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2", "--dark"], sb.ctx());
    expect(sb.stdout[0]).toBe(`created ${profilePath(sb)}`);
    expect(sb.stdout).toContain(
      'next: in iTerm2, open Settings > Profiles, select "M3L Dark", then Other Actions > Set as Default.',
    );
    expect(sb.stdout).toHaveLength(2);
  });

  test("--both hint names the profile M3L", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2"], sb.ctx());
    expect(sb.stdout).toContain(
      'next: in iTerm2, open Settings > Profiles, select "M3L", then Other Actions > Set as Default.',
    );
  });

  test("never touches the binary preferences plist", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2"], sb.ctx());
    const keys = [...(await sb.snapshot()).keys()];
    expect(keys.some((k) => k.includes("com.googlecode.iterm2"))).toBe(false);
    expect(keys.filter((k) => !k.endsWith("/"))).toEqual([
      "home/Library/Application Support/iTerm2/DynamicProfiles/m3l.plist",
    ]);
  });

  test("second run is unchanged, no backup, next hint still printed", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2"], sb.ctx());
    const first = await sb.snapshot();
    sb.stdout.length = 0;
    expect(await run(["install", "iterm2"], sb.ctx())).toBe(0);
    expect(sb.stdout[0]).toBe(`unchanged ${profilePath(sb)}`);
    expect(sb.stdout.some((l) => l.startsWith("next:"))).toBe(true);
    expect(await sb.snapshot()).toEqual(first);
  });

  test("switching variant updates the same file with a backup of the old one", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "iterm2", "--light"], sb.ctx());
    const old = await sb.read(profilePath(sb));
    sb.stdout.length = 0;
    expect(await run(["install", "iterm2", "--dark"], sb.ctx())).toBe(0);
    const backup = `${backupsDir(sb)}/m3l.plist.m3l-backup-${STAMP}`;
    expect(sb.stdout[0]).toBe(`updated ${profilePath(sb)} (backup: ${backup})`);
    expect(await sb.read(backup)).toBe(old);
    expect(tight(await sb.read(profilePath(sb)))).toContain(
      "<key>Name</key><string>M3L Dark</string>",
    );
  });

  test("backup collision appends -1", async () => {
    sb = await makeSandbox("darwin");
    const backup = `${backupsDir(sb)}/m3l.plist.m3l-backup-${STAMP}`;
    await sb.write(profilePath(sb), "stale\n");
    await sb.write(backup, "earlier backup\n");
    await run(["install", "iterm2"], sb.ctx());
    expect(await sb.read(backup)).toBe("earlier backup\n");
    expect(await sb.read(`${backup}-1`)).toBe("stale\n");
  });

  test("dry run writes nothing and says would create", async () => {
    sb = await makeSandbox("darwin");
    const before = await sb.snapshot();
    expect(await run(["install", "iterm2", "--dry-run"], sb.ctx())).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout[0]).toBe(`would create ${profilePath(sb)}`);
    expect(sb.stdout.some((l) => l.startsWith("next:"))).toBe(true);
  });

  test("dry run over a differing file says would update and changes nothing", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(profilePath(sb), "stale\n");
    const before = await sb.snapshot();
    await run(["install", "iterm2", "--dry-run"], sb.ctx());
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout[0]).toContain(`would update ${profilePath(sb)}`);
  });

  test("a preset with no colour entries exits 1 and writes nothing", async () => {
    sb = await makeSandbox("darwin");
    const assets = join(sb.root, "assets");
    await sb.write(
      join(assets, "iterm2", "m3l-light.itermcolors"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n</dict>\n</plist>\n',
    );
    await sb.write(
      join(assets, "iterm2", "m3l-dark.itermcolors"),
      await readAsset("iterm2", "m3l-dark.itermcolors"),
    );
    const before = await sb.snapshot();
    const code = await run(
      ["install", "iterm2"],
      sb.ctx({ assetsDir: assets }),
    );
    expect(code).toBe(1);
    expect(sb.stderr.length).toBeGreaterThan(0);
    expect(await sb.snapshot()).toEqual(before);
  });
});

describe("iterm2 backups, links, modes (round 2)", () => {
  test("A1: the backup goes to m3l-backups, not DynamicProfiles", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(profilePath(sb), "stale\n");
    await run(["install", "iterm2"], sb.ctx());
    const files = [...(await sb.snapshot()).keys()].filter(
      (k) => !k.endsWith("/"),
    );
    expect(files.sort()).toEqual([
      `home/Library/Application Support/iTerm2/DynamicProfiles/m3l.plist`,
      `home/Library/Application Support/iTerm2/m3l-backups/m3l.plist.m3l-backup-${STAMP}`,
    ]);
    expect(
      await sb.read(join(backupsDir(sb), `m3l.plist.m3l-backup-${STAMP}`)),
    ).toBe("stale\n");
  });

  test("A2: a symlinked profile stays a link; target updated; backup holds the old text", async () => {
    sb = await makeSandbox("darwin");
    const real = join(sb.root, "dotfiles", "m3l-real.plist");
    await sb.write(real, "stale\n");
    await mkdir(join(profilePath(sb), ".."), { recursive: true });
    await symlink(real, profilePath(sb));
    expect(await run(["install", "iterm2", "--dark"], sb.ctx())).toBe(0);
    expect((await lstat(profilePath(sb))).isSymbolicLink()).toBe(true);
    expect(await readlink(profilePath(sb))).toBe(real);
    expect(tight(await sb.read(real))).toContain(
      "<key>Name</key><string>M3L Dark</string>",
    );
    const profile = profilePath(sb);
    const line = sb.stdout.find((l) =>
      l.startsWith(`updated ${profile} (backup: `),
    );
    const match = /\(backup: (.+)\)$/.exec(line ?? "");
    expect(match).not.toBeNull();
    expect(await sb.read((match as RegExpExecArray)[1] as string)).toBe(
      "stale\n",
    );
  });

  test("A3: a rewritten profile keeps mode 0600", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(profilePath(sb), "stale\n");
    await chmod(profilePath(sb), 0o600);
    await run(["install", "iterm2"], sb.ctx());
    expect(tight(await sb.read(profilePath(sb)))).toContain(
      "<key>Name</key><string>M3L</string>",
    );
    expect((await stat(profilePath(sb))).mode & 0o777).toBe(0o600);
  });

  test("A4: a rewrite leaves no temp files behind", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(profilePath(sb), "stale\n");
    await run(["install", "iterm2"], sb.ctx());
    expect(
      [...(await sb.snapshot()).keys()].some((k) => k.includes("m3l-tmp")),
    ).toBe(false);
  });
});
