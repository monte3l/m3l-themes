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

async function winSandbox(): Promise<{ s: Sandbox; local: string }> {
  const s = await makeSandbox("win32");
  const local = join(s.root, "LocalAppData");
  return {
    s: { ...s, ctx: (o) => s.ctx({ env: { LOCALAPPDATA: local }, ...o }) },
    local,
  };
}

const stable = (local: string): string =>
  join(
    local,
    "Packages",
    "Microsoft.WindowsTerminal_8wekyb3d8bbwe",
    "LocalState",
    "settings.json",
  );
const preview = (local: string): string =>
  join(
    local,
    "Packages",
    "Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe",
    "LocalState",
    "settings.json",
  );
const unpackaged = (local: string): string =>
  join(local, "Microsoft", "Windows Terminal", "settings.json");
const fragment = (local: string): string =>
  join(
    local,
    "Microsoft",
    "Windows Terminal",
    "Fragments",
    "m3l-themes",
    "m3l.json",
  );

const NEXT_NO_SETTINGS =
  'next: open Windows Terminal once so it creates settings.json, then run this again (or pick "M3L Light"/"M3L Dark" in Settings > Profiles > Defaults > Appearance).';

describe("windows terminal fragment", () => {
  test.each([[[]], [["--both"]], [["--light"]], [["--dark"]]])(
    "fragment is copied unchanged for flags %j; no settings -> next hint",
    async (flags) => {
      const w = await winSandbox();
      sb = w.s;
      expect(
        await run(["install", "windows-terminal", ...flags], sb.ctx()),
      ).toBe(0);
      expect(await sb.read(fragment(w.local))).toBe(
        await readAsset("windows-terminal", "m3l.json"),
      );
      expect(sb.stdout[0]).toBe(`created ${fragment(w.local)}`);
      expect(sb.stdout).toContain(NEXT_NO_SETTINGS);
      expect(sb.stdout).toHaveLength(2);
      const files = [...(await sb.snapshot()).keys()].filter(
        (k) => !k.endsWith("/"),
      );
      expect(files).toHaveLength(1);
    },
  );

  test("missing LOCALAPPDATA exits 1", async () => {
    sb = await makeSandbox("win32", {});
    const before = await sb.snapshot();
    expect(await run(["install", "windows-terminal"], sb.ctx())).toBe(1);
    expect(sb.stderr.join("\n")).toContain("LOCALAPPDATA is not set");
    expect(await sb.snapshot()).toEqual(before);
  });

  test("empty LOCALAPPDATA exits 1", async () => {
    sb = await makeSandbox("win32", { LOCALAPPDATA: "" });
    expect(await run(["install", "windows-terminal"], sb.ctx())).toBe(1);
    expect(sb.stderr.join("\n")).toContain("LOCALAPPDATA is not set");
  });

  test("changed fragment is backed up and restored; second run unchanged", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(fragment(w.local), "{}\n");
    await run(["install", "windows-terminal"], sb.ctx());
    const backup = `${fragment(w.local)}.m3l-backup-${STAMP}`;
    expect(await sb.read(backup)).toBe("{}\n");
    expect(sb.stdout[0]).toBe(
      `updated ${fragment(w.local)} (backup: ${backup})`,
    );
    const snap = await sb.snapshot();
    sb.stdout.length = 0;
    await run(["install", "windows-terminal"], sb.ctx());
    expect(sb.stdout[0]).toBe(`unchanged ${fragment(w.local)}`);
    expect(await sb.snapshot()).toEqual(snap);
  });

  test("backup collision appends -1", async () => {
    const w = await winSandbox();
    sb = w.s;
    const backup = `${fragment(w.local)}.m3l-backup-${STAMP}`;
    await sb.write(fragment(w.local), "{}\n");
    await sb.write(backup, "older\n");
    await run(["install", "windows-terminal"], sb.ctx());
    expect(await sb.read(backup)).toBe("older\n");
    expect(await sb.read(`${backup}-1`)).toBe("{}\n");
  });

  test("dry run writes nothing, creates no directory", async () => {
    const w = await winSandbox();
    sb = w.s;
    const before = await sb.snapshot();
    expect(
      await run(["install", "windows-terminal", "--dry-run"], sb.ctx()),
    ).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout[0]).toBe(`would create ${fragment(w.local)}`);
  });
});

describe("windows terminal activation", () => {
  test.each([
    [["--light"], "M3L Light"],
    [["--dark"], "M3L Dark"],
    [["--both"], { light: "M3L Light", dark: "M3L Dark" }],
    [[], { light: "M3L Light", dark: "M3L Dark" }],
  ] as const)(
    "flags %j set profiles.defaults.colorScheme",
    async (flags, expected) => {
      const w = await winSandbox();
      sb = w.s;
      await sb.write(
        stable(w.local),
        JSON.stringify({
          profiles: { defaults: { fontSize: 11 }, list: [] },
          theme: "dark",
        }),
      );
      expect(
        await run(["install", "windows-terminal", ...flags], sb.ctx()),
      ).toBe(0);
      const text = await sb.read(stable(w.local));
      const parsed = JSON.parse(text) as {
        profiles: { defaults: Record<string, unknown> };
        theme: string;
      };
      expect(parsed.profiles.defaults).toEqual({
        fontSize: 11,
        colorScheme: expected,
      });
      expect(parsed.theme).toBe("dark");
      expect(text.endsWith("\n")).toBe(true);
      expect(text).toBe(`${JSON.stringify(parsed, null, 4)}\n`);
      expect(sb.stdout.some((l) => l.startsWith("next:"))).toBe(false);
      expect(
        sb.stdout.some((l) =>
          l.startsWith(`updated ${stable(w.local)} (backup: `),
        ),
      ).toBe(true);
      expect(await sb.read(`${stable(w.local)}.m3l-backup-${STAMP}`)).toContain(
        "fontSize",
      );
    },
  );

  test("all three settings locations are updated when present", async () => {
    const w = await winSandbox();
    sb = w.s;
    for (const p of [stable(w.local), preview(w.local), unpackaged(w.local)]) {
      await sb.write(p, '{ "profiles": { "defaults": {}, "list": [] } }');
    }
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    for (const p of [stable(w.local), preview(w.local), unpackaged(w.local)]) {
      const parsed = JSON.parse(await sb.read(p)) as {
        profiles: { defaults: { colorScheme: string } };
      };
      expect(parsed.profiles.defaults.colorScheme).toBe("M3L Dark");
      expect(sb.stdout.some((l) => l.startsWith(`updated ${p} `))).toBe(true);
    }
  });

  test("only existing settings files are touched", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(preview(w.local), "{}");
    await run(["install", "windows-terminal", "--light"], sb.ctx());
    const files = [...(await sb.snapshot()).keys()].filter(
      (k) => !k.endsWith("/"),
    );
    expect(files.some((k) => k.includes("WindowsTerminal_8wekyb3d8bbwe"))).toBe(
      false,
    );
    expect(
      files.some((k) => k.endsWith("Windows Terminal/settings.json")),
    ).toBe(false);
    expect(
      (JSON.parse(await sb.read(preview(w.local))) as { profiles: unknown })
        .profiles,
    ).toEqual({ defaults: { colorScheme: "M3L Light" } });
  });

  test("creates profiles and profiles.defaults when missing", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "theme": "dark" }');
    await sb.write(preview(w.local), '{ "profiles": { "list": [] } }');
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    expect(JSON.parse(await sb.read(stable(w.local)))).toEqual({
      theme: "dark",
      profiles: { defaults: { colorScheme: "M3L Dark" } },
    });
    expect(JSON.parse(await sb.read(preview(w.local)))).toEqual({
      profiles: { list: [], defaults: { colorScheme: "M3L Dark" } },
    });
  });

  test("JSONC: comments, trailing commas and a // inside a string", async () => {
    const w = await winSandbox();
    sb = w.s;
    const original = [
      "// top comment",
      "{",
      '  "startingDirectory": "C:\\\\a//b", /* block */',
      '  "note": "has /* not a comment */ and \\" quote // here",',
      '  "profiles": {',
      '    "defaults": { "fontSize": 12, },',
      '    "list": [ { "name": "A", }, ],',
      "  },",
      "}",
      "",
    ].join("\n");
    await sb.write(stable(w.local), original);
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    const parsed = JSON.parse(await sb.read(stable(w.local))) as Record<
      string,
      unknown
    >;
    expect(parsed).toEqual({
      startingDirectory: "C:\\a//b",
      note: 'has /* not a comment */ and " quote // here',
      profiles: {
        defaults: { fontSize: 12, colorScheme: "M3L Dark" },
        list: [{ name: "A" }],
      },
    });
    const backup = `${stable(w.local)}.m3l-backup-${STAMP}`;
    expect(await sb.read(backup)).toBe(original);
    expect(sb.stderr).toContain(
      `note: comments in ${stable(w.local)} were not kept; they are in ${backup}`,
    );
  });

  test("no comment note when the original had no comments", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(
      stable(w.local),
      '{ "note": "a // b", "profiles": { "defaults": {} } }',
    );
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    expect(sb.stderr.filter((l) => l.startsWith("note: comments"))).toEqual([]);
  });

  test("keeps CRLF line endings when rewriting", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(
      stable(w.local),
      '{\r\n  "profiles": { "defaults": {} }\r\n}\r\n',
    );
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    const text = await sb.read(stable(w.local));
    expect(text).toContain("\r\n");
    expect(text.replace(/\r\n/g, "")).not.toContain("\n");
    expect(JSON.parse(text)).toEqual({
      profiles: { defaults: { colorScheme: "M3L Dark" } },
    });
  });

  test("already-set value is unchanged, comments and all, with no backup", async () => {
    const w = await winSandbox();
    sb = w.s;
    const original =
      '// mine\n{ "profiles": { "defaults": { "colorScheme": { "dark": "M3L Dark", "light": "M3L Light" }, }, }, }\n';
    await sb.write(stable(w.local), original);
    await run(["install", "windows-terminal", "--both"], sb.ctx());
    expect(await sb.read(stable(w.local))).toBe(original);
    expect(sb.stdout).toContain(`unchanged ${stable(w.local)}`);
    const keys = [...(await sb.snapshot()).keys()];
    expect(keys.some((k) => k.includes("m3l-backup"))).toBe(false);
  });

  test("second run is all unchanged", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    await run(["install", "windows-terminal", "--both"], sb.ctx());
    const first = await sb.snapshot();
    sb.stdout.length = 0;
    expect(await run(["install", "windows-terminal", "--both"], sb.ctx())).toBe(
      0,
    );
    expect(sb.stdout).toHaveLength(2);
    for (const line of sb.stdout)
      expect(line.startsWith("unchanged ")).toBe(true);
    expect(await sb.snapshot()).toEqual(first);
  });

  test("legacy array profiles are skipped with a stderr line, file untouched, exit 0", async () => {
    const w = await winSandbox();
    sb = w.s;
    const original = '{ "profiles": [ { "name": "A" } ] }\n';
    await sb.write(stable(w.local), original);
    await sb.write(preview(w.local), '{ "profiles": { "defaults": {} } }');
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    expect(await sb.read(stable(w.local))).toBe(original);
    expect(sb.stderr).toContain(
      `skipped ${stable(w.local)} (profiles is a list; set colorScheme by hand)`,
    );
    expect(JSON.parse(await sb.read(preview(w.local)))).toEqual({
      profiles: { defaults: { colorScheme: "M3L Dark" } },
    });
    const keys = [...(await sb.snapshot()).keys()];
    expect(
      keys.some(
        (k) =>
          k.includes("WindowsTerminal_8wekyb3d8bbwe") && k.includes("backup"),
      ),
    ).toBe(false);
  });

  test("a profile with its own colorScheme gets one note line each", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(
      stable(w.local),
      JSON.stringify({
        profiles: {
          defaults: {},
          list: [
            { name: "PowerShell", colorScheme: "Campbell" },
            { name: "Ubuntu" },
            { name: "Cmd", colorScheme: "One Half Dark" },
          ],
        },
      }),
    );
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    const notes = sb.stderr.filter((l) =>
      l.includes("sets its own colorScheme"),
    );
    expect(notes).toEqual([
      'note: profile "PowerShell" sets its own colorScheme, which overrides the default',
      'note: profile "Cmd" sets its own colorScheme, which overrides the default',
    ]);
  });

  test("unparseable settings.json exits 1 naming the file, file untouched", async () => {
    const w = await winSandbox();
    sb = w.s;
    const broken = '{ "profiles": { "defaults": ';
    await sb.write(stable(w.local), broken);
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      1,
    );
    expect(sb.stderr.join("\n")).toContain(stable(w.local));
    expect(await sb.read(stable(w.local))).toBe(broken);
    const keys = [...(await sb.snapshot()).keys()];
    expect(keys.some((k) => k.includes("m3l-backup"))).toBe(false);
  });

  test("dry run over an existing settings file writes nothing and says would update", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    const before = await sb.snapshot();
    expect(
      await run(["install", "windows-terminal", "--dry-run"], sb.ctx()),
    ).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout).toContain(`would create ${fragment(w.local)}`);
    expect(
      sb.stdout.some((l) => l.startsWith(`would update ${stable(w.local)}`)),
    ).toBe(true);
  });
});

describe("windows terminal round 2 amendments", () => {
  test("A1 does not apply: settings.json and the fragment keep their backups beside them", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    await sb.write(fragment(w.local), "{}\n");
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    expect(await sb.read(`${stable(w.local)}.m3l-backup-${STAMP}`)).toBe(
      '{ "profiles": { "defaults": {} } }',
    );
    expect(await sb.read(`${fragment(w.local)}.m3l-backup-${STAMP}`)).toBe(
      "{}\n",
    );
  });

  test("A2: a symlinked settings.json stays a link; target updated; backup holds the old text", async () => {
    const w = await winSandbox();
    sb = w.s;
    const real = join(sb.root, "dotfiles", "settings-real.json");
    const original = '{ "profiles": { "defaults": {} } }';
    await sb.write(real, original);
    await mkdir(join(stable(w.local), ".."), { recursive: true });
    await symlink(real, stable(w.local));
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    expect((await lstat(stable(w.local))).isSymbolicLink()).toBe(true);
    expect(await readlink(stable(w.local))).toBe(real);
    expect(JSON.parse(await sb.read(real))).toEqual({
      profiles: { defaults: { colorScheme: "M3L Dark" } },
    });
    const line = sb.stdout.find((l) =>
      l.startsWith(`updated ${stable(w.local)} (backup: `),
    );
    const match = /\(backup: (.+)\)$/.exec(line ?? "");
    expect(match).not.toBeNull();
    expect(await sb.read((match as RegExpExecArray)[1] as string)).toBe(
      original,
    );
  });

  test("A2: a dangling symlinked settings.json is a runtime failure naming the file", async () => {
    const w = await winSandbox();
    sb = w.s;
    const real = join(sb.root, "dotfiles", "gone.json");
    await mkdir(join(stable(w.local), ".."), { recursive: true });
    await symlink(real, stable(w.local));
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      1,
    );
    expect(sb.stderr.join("\n")).toContain(stable(w.local));
    expect((await lstat(stable(w.local))).isSymbolicLink()).toBe(true);
    await expect(stat(real)).rejects.toMatchObject({ code: "ENOENT" });
  });

  test("A3: a rewritten settings.json keeps mode 0600", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    await chmod(stable(w.local), 0o600);
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    expect(JSON.parse(await sb.read(stable(w.local)))).toEqual({
      profiles: { defaults: { colorScheme: "M3L Dark" } },
    });
    expect((await stat(stable(w.local))).mode & 0o777).toBe(0o600);
  });

  test("A4: a rewrite leaves no temp files behind", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    await run(["install", "windows-terminal", "--dark"], sb.ctx());
    expect(
      [...(await sb.snapshot()).keys()].some((k) => k.includes("m3l-tmp")),
    ).toBe(false);
  });

  test("A5: a BOM settings.json is parsed and the BOM kept on write", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(
      stable(w.local),
      '\uFEFF{ "profiles": { "defaults": { "fontSize": 12 } } }',
    );
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    const text = await sb.read(stable(w.local));
    expect(text.startsWith("\uFEFF{")).toBe(true);
    expect(JSON.parse(text.slice(1))).toEqual({
      profiles: { defaults: { fontSize: 12, colorScheme: "M3L Dark" } },
    });
  });

  test("A5: a BOM settings.json already matching is unchanged", async () => {
    const w = await winSandbox();
    sb = w.s;
    const original =
      '\uFEFF{ // keep\n "profiles": { "defaults": { "colorScheme": "M3L Dark" } } }';
    await sb.write(stable(w.local), original);
    expect(await run(["install", "windows-terminal", "--dark"], sb.ctx())).toBe(
      0,
    );
    expect(sb.stdout).toContain(`unchanged ${stable(w.local)}`);
    expect(await sb.read(stable(w.local))).toBe(original);
  });

  test("A7: dry run prints the comments note to stderr and writes nothing", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(
      stable(w.local),
      '{ // mine\n "profiles": { "defaults": {} } }',
    );
    const before = await sb.snapshot();
    expect(
      await run(
        ["install", "windows-terminal", "--dark", "--dry-run"],
        sb.ctx(),
      ),
    ).toBe(0);
    expect(await sb.snapshot()).toEqual(before);
    expect(sb.stdout).toContain(`would update ${stable(w.local)}`);
    expect(sb.stderr).toContain(
      `note: comments in ${stable(w.local)} would not be kept; the backup would hold them`,
    );
  });

  test("A7: no dry-run note without comments, or when the file is unchanged", async () => {
    const w = await winSandbox();
    sb = w.s;
    await sb.write(stable(w.local), '{ "profiles": { "defaults": {} } }');
    await sb.write(
      preview(w.local),
      '{ // kept\n "profiles": { "defaults": { "colorScheme": "M3L Dark" } } }',
    );
    await run(["install", "windows-terminal", "--dark", "--dry-run"], sb.ctx());
    expect(sb.stderr.filter((l) => l.includes("comments"))).toEqual([]);
  });

  test(
    "A8: a 1 MB settings.json with many commas parses in linear time",
    { timeout: 20_000 },
    async () => {
      const w = await winSandbox();
      sb = w.s;
      const count = 400_000;
      const text = `{ "big": [${"1,".repeat(count)}], "profiles": { "defaults": {} } }`;
      expect(text.length).toBeGreaterThan(800_000);
      await sb.write(stable(w.local), text);
      const started = performance.now();
      const code = await run(
        ["install", "windows-terminal", "--dark"],
        sb.ctx(),
      );
      const elapsed = performance.now() - started;
      expect(code).toBe(0);
      const parsed = JSON.parse(await sb.read(stable(w.local))) as {
        big: number[];
        profiles: unknown;
      };
      expect(parsed.big).toHaveLength(count);
      expect(parsed.profiles).toEqual({
        defaults: { colorScheme: "M3L Dark" },
      });
      expect(elapsed).toBeLessThan(2000);
    },
  );
});
