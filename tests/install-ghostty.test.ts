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

const BOTH = "light:m3l-light,dark:m3l-dark";

describe.each(["linux", "darwin"] as const)("ghostty on %s", (platform) => {
  test.each([
    [["--both"], BOTH, ["m3l-light", "m3l-dark"]],
    [[], BOTH, ["m3l-light", "m3l-dark"]],
    [["--light"], "m3l-light", ["m3l-light"]],
    [["--dark"], "m3l-dark", ["m3l-dark"]],
  ])("variant %j", async (flags, value, themes) => {
    sb = await makeSandbox(platform);
    const code = await run(["install", "ghostty", ...flags], sb.ctx());
    expect(code).toBe(0);
    const themesDir = join(sb.home, ".config", "ghostty", "themes");
    for (const name of themes) {
      expect(await sb.read(join(themesDir, name))).toBe(
        await readAsset("ghostty", name),
      );
      expect(sb.stdout).toContain(`created ${join(themesDir, name)}`);
    }
    const snap = await sb.snapshot();
    const installed = [...snap.keys()].filter(
      (k) => k.includes("/themes/") && !k.endsWith("/"),
    );
    expect(installed).toHaveLength(themes.length);
    const configPath =
      platform === "linux"
        ? join(sb.home, ".config", "ghostty", "config.ghostty")
        : join(
            sb.home,
            "Library",
            "Application Support",
            "com.mitchellh.ghostty",
            "config.ghostty",
          );
    expect(await sb.read(configPath)).toBe(`theme = ${value}\n`);
    expect(sb.stdout).toContain(`created ${configPath}`);
    expect(sb.stdout).toHaveLength(themes.length + 1);
  });
});

describe("ghostty config editing (linux)", () => {
  const cfg = (s: Sandbox): string =>
    join(s.home, ".config", "ghostty", "config.ghostty");

  test("replaces the LAST active theme line, leaves others and comments byte-for-byte", async () => {
    sb = await makeSandbox("linux");
    const before = [
      "# theme = comment-one",
      "theme = first",
      "font-size = 12",
      "  # theme = indented comment",
      "theme=second",
      "# theme = trailing comment",
      "",
    ].join("\n");
    await sb.write(cfg(sb), before);
    expect(await run(["install", "ghostty", "--dark"], sb.ctx())).toBe(0);
    const expected = before.replace("theme=second", "theme = m3l-dark");
    expect(await sb.read(cfg(sb))).toBe(expected);
    expect(
      sb.stdout.some((l) =>
        l.startsWith(`updated ${cfg(sb as Sandbox)} (backup: `),
      ),
    ).toBe(true);
  });

  test("appends with a newline when the file lacks a trailing newline", async () => {
    sb = await makeSandbox("linux");
    await sb.write(cfg(sb), "font-size = 12");
    await run(["install", "ghostty", "--light"], sb.ctx());
    expect(await sb.read(cfg(sb))).toBe("font-size = 12\ntheme = m3l-light\n");
  });

  test("appends directly when the file ends with a newline", async () => {
    sb = await makeSandbox("linux");
    await sb.write(cfg(sb), "# theme = nope\nfont-size = 12\n");
    await run(["install", "ghostty", "--light"], sb.ctx());
    expect(await sb.read(cfg(sb))).toBe(
      "# theme = nope\nfont-size = 12\ntheme = m3l-light\n",
    );
  });

  test("keeps CRLF line endings on replace", async () => {
    sb = await makeSandbox("linux");
    await sb.write(
      cfg(sb),
      "font-size = 12\r\ntheme = old\r\nbackground = #000\r\n",
    );
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(cfg(sb))).toBe(
      "font-size = 12\r\ntheme = m3l-dark\r\nbackground = #000\r\n",
    );
  });

  test("keeps CRLF line endings on append", async () => {
    sb = await makeSandbox("linux");
    await sb.write(cfg(sb), "font-size = 12\r\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(cfg(sb))).toBe(
      "font-size = 12\r\ntheme = m3l-dark\r\n",
    );
  });

  test("honours XDG_CONFIG_HOME", async () => {
    const xdgName = "xdg-config";
    sb = await makeSandbox("linux");
    const xdg = join(sb.root, xdgName);
    const code = await run(
      ["install", "ghostty", "--dark"],
      sb.ctx({ env: { XDG_CONFIG_HOME: xdg } }),
    );
    expect(code).toBe(0);
    expect(await sb.read(join(xdg, "ghostty", "themes", "m3l-dark"))).toBe(
      await readAsset("ghostty", "m3l-dark"),
    );
    expect(await sb.read(join(xdg, "ghostty", "config.ghostty"))).toBe(
      "theme = m3l-dark\n",
    );
    const snap = await sb.snapshot();
    expect([...snap.keys()].some((k) => k.startsWith("home/.config"))).toBe(
      false,
    );
  });

  test("empty XDG_CONFIG_HOME falls back to ~/.config", async () => {
    sb = await makeSandbox("linux");
    await run(
      ["install", "ghostty", "--dark"],
      sb.ctx({ env: { XDG_CONFIG_HOME: "" } }),
    );
    expect(await sb.read(cfg(sb))).toBe("theme = m3l-dark\n");
  });

  test("an existing legacy `config` file is preferred over a new config.ghostty", async () => {
    sb = await makeSandbox("linux");
    const legacy = join(sb.home, ".config", "ghostty", "config");
    await sb.write(legacy, "font-size = 12\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(legacy)).toBe("font-size = 12\ntheme = m3l-dark\n");
    const snap = await sb.snapshot();
    expect([...snap.keys()].some((k) => k.endsWith("config.ghostty"))).toBe(
      false,
    );
  });

  test("config.ghostty wins when both config.ghostty and config exist", async () => {
    sb = await makeSandbox("linux");
    const dir = join(sb.home, ".config", "ghostty");
    await sb.write(join(dir, "config.ghostty"), "a = 1\n");
    await sb.write(join(dir, "config"), "b = 2\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(join(dir, "config.ghostty"))).toBe(
      "a = 1\ntheme = m3l-dark\n",
    );
    expect(await sb.read(join(dir, "config"))).toBe("b = 2\n");
  });
});

describe("ghostty config path choice (darwin)", () => {
  const app = (s: Sandbox): string =>
    join(s.home, "Library", "Application Support", "com.mitchellh.ghostty");
  const xdgDir = (s: Sandbox): string => join(s.home, ".config", "ghostty");

  test("existing app-support config.ghostty is used", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(join(app(sb), "config.ghostty"), "a = 1\n");
    await sb.write(join(xdgDir(sb), "config.ghostty"), "x = 1\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(join(app(sb), "config.ghostty"))).toBe(
      "a = 1\ntheme = m3l-dark\n",
    );
    expect(await sb.read(join(xdgDir(sb), "config.ghostty"))).toBe("x = 1\n");
  });

  test("existing app-support legacy config is used", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(join(app(sb), "config"), "a = 1\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(join(app(sb), "config"))).toBe(
      "a = 1\ntheme = m3l-dark\n",
    );
  });

  test("falls back to an existing XDG config when app-support has none", async () => {
    sb = await makeSandbox("darwin");
    await sb.write(join(xdgDir(sb), "config"), "x = 1\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(join(xdgDir(sb), "config"))).toBe(
      "x = 1\ntheme = m3l-dark\n",
    );
    const snap = await sb.snapshot();
    expect(
      [...snap.keys()].some((k) => k.includes("Application Support")),
    ).toBe(false);
  });

  test("themes still go to the XDG themes dir on macOS", async () => {
    sb = await makeSandbox("darwin");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(join(xdgDir(sb), "themes", "m3l-dark"))).toBe(
      await readAsset("ghostty", "m3l-dark"),
    );
  });
});

describe("ghostty file safety", () => {
  test("second run is all unchanged and makes no backup", async () => {
    sb = await makeSandbox("linux");
    await run(["install", "ghostty"], sb.ctx());
    const first = await sb.snapshot();
    sb.stdout.length = 0;
    expect(await run(["install", "ghostty"], sb.ctx())).toBe(0);
    expect(sb.stdout).toHaveLength(3);
    for (const line of sb.stdout)
      expect(line.startsWith("unchanged ")).toBe(true);
    expect(await sb.snapshot()).toEqual(first);
  });

  test("differing theme file is backed up with the stamp and old content", async () => {
    sb = await makeSandbox("linux");
    const target = join(sb.home, ".config", "ghostty", "themes", "m3l-dark");
    await sb.write(target, "old theme\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    const backup = join(
      sb.home,
      ".config",
      "ghostty",
      "m3l-backups",
      `m3l-dark.m3l-backup-${STAMP}`,
    );
    expect(await sb.read(backup)).toBe("old theme\n");
    expect(await sb.read(target)).toBe(await readAsset("ghostty", "m3l-dark"));
    expect(sb.stdout).toContain(`updated ${target} (backup: ${backup})`);
  });

  test("backup name collision appends -1 then -2 and never overwrites", async () => {
    sb = await makeSandbox("linux");
    const target = join(sb.home, ".config", "ghostty", "themes", "m3l-dark");
    const b0 = join(
      sb.home,
      ".config",
      "ghostty",
      "m3l-backups",
      `m3l-dark.m3l-backup-${STAMP}`,
    );
    await sb.write(target, "current\n");
    await sb.write(b0, "keep me 0\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(b0)).toBe("keep me 0\n");
    expect(await sb.read(`${b0}-1`)).toBe("current\n");

    await sb.write(target, "current again\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(b0)).toBe("keep me 0\n");
    expect(await sb.read(`${b0}-1`)).toBe("current\n");
    expect(await sb.read(`${b0}-2`)).toBe("current again\n");
  });

  test("config edit that changes the file is backed up with old content", async () => {
    sb = await makeSandbox("linux");
    const config = join(sb.home, ".config", "ghostty", "config.ghostty");
    await sb.write(config, "theme = old\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(`${config}.m3l-backup-${STAMP}`)).toBe(
      "theme = old\n",
    );
  });

  test("a config already holding the theme line is unchanged", async () => {
    sb = await makeSandbox("linux");
    const config = join(sb.home, ".config", "ghostty", "config.ghostty");
    await sb.write(config, "font-size = 12\ntheme = m3l-dark\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(sb.stdout).toContain(`unchanged ${config}`);
    const snap = await sb.snapshot();
    expect([...snap.keys()].some((k) => k.includes("m3l-backup"))).toBe(false);
  });

  test("dry run on a fresh home writes nothing, not even directories", async () => {
    sb = await makeSandbox("linux");
    const before = await sb.snapshot();
    expect(await run(["install", "ghostty", "--dry-run"], sb.ctx())).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout).toHaveLength(3);
    for (const line of sb.stdout)
      expect(line.startsWith("would create ")).toBe(true);
  });

  test("dry run over differing files says would update and changes nothing", async () => {
    sb = await makeSandbox("linux");
    const dir = join(sb.home, ".config", "ghostty");
    await sb.write(join(dir, "themes", "m3l-dark"), "old\n");
    await sb.write(
      join(dir, "themes", "m3l-light"),
      await readAsset("ghostty", "m3l-light"),
    );
    await sb.write(join(dir, "config.ghostty"), "theme = old\n");
    const before = await sb.snapshot();
    expect(await run(["install", "ghostty", "--dry-run"], sb.ctx())).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    const out = sb.stdout.join("\n");
    expect(out).toContain(`would update ${join(dir, "themes", "m3l-dark")}`);
    expect(out).toContain(`unchanged ${join(dir, "themes", "m3l-light")}`);
    expect(out).toContain(`would update ${join(dir, "config.ghostty")}`);
  });

  test("a directory squatting on the theme path is a runtime failure naming the file", async () => {
    sb = await makeSandbox("linux");
    const target = join(sb.home, ".config", "ghostty", "themes", "m3l-dark");
    await mkdir(target, { recursive: true });
    const code = await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(code).toBe(1);
    expect(sb.stderr.join("\n")).toContain(target);
  });
});

describe("ghostty backups, links, modes (round 2)", () => {
  const ghosttyDir = (s: Sandbox): string => join(s.home, ".config", "ghostty");

  test("A1: no backup of a theme file is left inside themes/", async () => {
    sb = await makeSandbox("linux");
    const themes = join(ghosttyDir(sb), "themes");
    await sb.write(join(themes, "m3l-dark"), "old theme\n");
    await sb.write(join(themes, "m3l-light"), "old light\n");
    await run(["install", "ghostty"], sb.ctx());
    const inThemes = [...(await sb.snapshot()).keys()].filter(
      (k) => k.includes("/themes/") && !k.endsWith("/"),
    );
    expect(inThemes.sort()).toEqual([
      "home/.config/ghostty/themes/m3l-dark",
      "home/.config/ghostty/themes/m3l-light",
    ]);
    const backups = join(ghosttyDir(sb), "m3l-backups");
    expect(await sb.read(join(backups, `m3l-light.m3l-backup-${STAMP}`))).toBe(
      "old light\n",
    );
  });

  test("A1: the config keeps its backup beside it", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    await sb.write(config, "theme = old\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(`${config}.m3l-backup-${STAMP}`)).toBe(
      "theme = old\n",
    );
    expect(sb.stdout).toContain(
      `updated ${config} (backup: ${config}.m3l-backup-${STAMP})`,
    );
  });

  test("A2: a symlinked config stays a link; target updated; backup holds the old text", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    const real = join(sb.root, "dotfiles", "ghostty-config");
    await sb.write(real, "font-size = 12\ntheme = old\n");
    await mkdir(ghosttyDir(sb), { recursive: true });
    await symlink(real, config);
    expect(await run(["install", "ghostty", "--dark"], sb.ctx())).toBe(0);
    expect((await lstat(config)).isSymbolicLink()).toBe(true);
    expect(await readlink(config)).toBe(real);
    expect(await sb.read(real)).toBe("font-size = 12\ntheme = m3l-dark\n");
    const line = sb.stdout.find((l) =>
      l.startsWith(`updated ${config} (backup: `),
    );
    expect(line).toBeDefined();
    const match = /\(backup: (.+)\)$/.exec(line ?? "");
    expect(match).not.toBeNull();
    expect(await sb.read((match as RegExpExecArray)[1] as string)).toBe(
      "font-size = 12\ntheme = old\n",
    );
  });

  test("A2: a symlinked theme file stays a link and its target gets the theme", async () => {
    sb = await makeSandbox("linux");
    const link = join(ghosttyDir(sb), "themes", "m3l-dark");
    const real = join(sb.root, "dotfiles", "m3l-dark-real");
    await sb.write(real, "old theme\n");
    await mkdir(join(ghosttyDir(sb), "themes"), { recursive: true });
    await symlink(real, link);
    expect(await run(["install", "ghostty", "--dark"], sb.ctx())).toBe(0);
    expect((await lstat(link)).isSymbolicLink()).toBe(true);
    expect(await sb.read(real)).toBe(await readAsset("ghostty", "m3l-dark"));
    expect(sb.stdout).toContain(
      `updated ${link} (backup: ${join(ghosttyDir(sb), "m3l-backups", `m3l-dark.m3l-backup-${STAMP}`)})`,
    );
  });

  test("A2: a dangling symlink is a runtime failure naming the file; nothing is created", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    const real = join(sb.root, "dotfiles", "gone");
    await mkdir(ghosttyDir(sb), { recursive: true });
    await symlink(real, config);
    expect(await run(["install", "ghostty", "--dark"], sb.ctx())).toBe(1);
    expect(sb.stderr.join("\n")).toContain(config);
    expect((await lstat(config)).isSymbolicLink()).toBe(true);
    await expect(stat(real)).rejects.toMatchObject({ code: "ENOENT" });
  });

  test("A3: a rewritten config keeps mode 0600", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    await sb.write(config, "theme = old\n");
    await chmod(config, 0o600);
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(config)).toBe("theme = m3l-dark\n");
    expect((await stat(config)).mode & 0o777).toBe(0o600);
  });

  test("A3: a rewritten theme file keeps mode 0640", async () => {
    sb = await makeSandbox("linux");
    const theme = join(ghosttyDir(sb), "themes", "m3l-dark");
    await sb.write(theme, "old\n");
    await chmod(theme, 0o640);
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(theme)).toBe(await readAsset("ghostty", "m3l-dark"));
    expect((await stat(theme)).mode & 0o777).toBe(0o640);
  });

  test("A4: a rewrite leaves no temp files behind", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    await sb.write(config, "theme = old\n");
    await run(["install", "ghostty"], sb.ctx());
    const keys = [...(await sb.snapshot()).keys()];
    expect(keys.some((k) => k.includes("m3l-tmp"))).toBe(false);
    expect(await sb.read(config)).toBe(
      "theme = light:m3l-light,dark:m3l-dark\n",
    );
  });

  test("A5: a BOM in the config is ignored for parsing and kept on write", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    await sb.write(config, "\uFEFFtheme = old\nfont-size = 12\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(await sb.read(config)).toBe(
      "\uFEFFtheme = m3l-dark\nfont-size = 12\n",
    );
  });

  test("A5: a BOM config already holding the theme is unchanged", async () => {
    sb = await makeSandbox("linux");
    const config = join(ghosttyDir(sb), "config.ghostty");
    await sb.write(config, "\uFEFFtheme = m3l-dark\n");
    await run(["install", "ghostty", "--dark"], sb.ctx());
    expect(sb.stdout).toContain(`unchanged ${config}`);
    expect(await sb.read(config)).toBe("\uFEFFtheme = m3l-dark\n");
  });
});
