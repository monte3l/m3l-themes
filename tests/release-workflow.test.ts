// Guards .github/workflows/release.yml: a release run can wait for an
// approval while main moves on, so every build and check must use the commit
// release-please released, never the run's own (tracker: M3L-362).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, test } from "vitest";

const RELEASED = "${{ fromJSON(needs.prepare.outputs.outputs_json).sha }}";

const text = readFileSync(
  new URL("../.github/workflows/release.yml", import.meta.url),
  "utf8",
);

/** Lines of the workflow with comment-only lines dropped. */
function codeLines(source: string): string[] {
  return source.split("\n").filter((line) => !/^\s*#/.test(line));
}

/** The body lines of one top-level job under `jobs:` (2-space indent). */
function jobLines(source: string, job: string): string[] {
  const lines = codeLines(source);
  const start = lines.findIndex((line) => line === `  ${job}:`);
  if (start === -1) throw new Error(`job ${job} not found`);
  const body: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {0,2}\S/.test(line)) break;
    body.push(line);
  }
  return body;
}

/** The steps of a job, each as its lines, split at `      - ` (6-space dash). */
function jobSteps(source: string, job: string): string[][] {
  const steps: string[][] = [];
  for (const line of jobLines(source, job)) {
    if (line.startsWith("      - ")) steps.push([line]);
    else if (steps.length > 0) steps.at(-1)?.push(line);
  }
  return steps;
}

function firstLocalCheckout(source: string, job: string): string[] {
  const step = jobSteps(source, job).find(
    (lines) =>
      lines.some((line) => /uses:\s*actions\/checkout@/.test(line)) &&
      !lines.some((line) => /^\s+repository:/.test(line)),
  );
  if (!step) throw new Error(`no local checkout step in ${job}`);
  return step;
}

function tagCheckStep(source: string, job: string): string[] {
  const step = jobSteps(source, job).find((lines) =>
    lines.some((line) => line.includes("git ls-remote")),
  );
  if (!step) throw new Error(`no tag-check step in ${job}`);
  return step;
}

function value(lines: string[], key: string): string | undefined {
  const match = lines
    .map((line) => new RegExp(`^\\s+(?:- )?${key}:\\s*(.*?)\\s*$`).exec(line))
    .find((m) => m !== null);
  return match?.[1];
}

const SWITCH_STEP = "Switch to the released commit, which must be on main";

function stepIndex(source: string, job: string, name: string): number {
  return jobSteps(source, job).findIndex((lines) =>
    lines.some((line) => line.includes(`name: ${name}`)),
  );
}

/** The `run: |` script of a step, dedented to its own indentation. */
function runScript(step: string[]): string {
  const start = step.findIndex((line) => /^\s+run:\s*\|\s*$/.test(line));
  if (start === -1) throw new Error("no block run script");
  const body = step.slice(start + 1);
  const indent = /^ */.exec(body[0] ?? "")?.[0].length ?? 0;
  return body.map((line) => line.slice(indent)).join("\n") + "\n";
}

describe("release.yml builds the released commit", () => {
  test("publish checks out the released commit", () => {
    expect(value(firstLocalCheckout(text, "publish"), "ref")).toBe(RELEASED);
  });

  test.each(["pack", "vsix"])(
    "%s checks out main in full, then switches to the released commit",
    (job) => {
      const checkout = firstLocalCheckout(text, job);
      expect(value(checkout, "ref")).toBe("main");
      expect(value(checkout, "fetch-depth")).toBe("0");

      const steps = jobSteps(text, job);
      const at = steps.findIndex((s) => s.join("\n") === checkout.join("\n"));
      const next = steps[at + 1] ?? [];
      expect(next.some((line) => line.includes(`name: ${SWITCH_STEP}`))).toBe(
        true,
      );
      expect(value(next, "RELEASED_SHA")).toBe(RELEASED);
    },
  );

  test.each(["publish", "vsix-attach"])(
    "%s tag check compares against the released commit",
    (job) => {
      expect(value(tagCheckStep(text, job), "BUILT_SHA")).toBe(RELEASED);
    },
  );

  test("finalize passes the released commit as built-sha", () => {
    const finalize = jobLines(text, "finalize");
    expect(value(finalize, "built-sha")).toBe(RELEASED);
  });

  test("publish-vscode is the only job whose local checkout has no ref", () => {
    // A checkout without `ref` also builds the run's own commit.
    const lines = codeLines(text);
    const jobsAt = lines.findIndex((line) => line === "jobs:");
    const jobs = lines
      .slice(jobsAt + 1)
      .flatMap((line) => /^ {2}([\w-]+):\s*$/.exec(line)?.[1] ?? []);
    expect(jobs.length).toBeGreaterThan(1);

    const withoutRef = jobs.filter((job) =>
      jobSteps(text, job).some(
        (step) =>
          step.some((line) => /uses:\s*actions\/checkout@/.test(line)) &&
          !step.some((line) => /^\s+repository:/.test(line)) &&
          value(step, "ref") === undefined,
      ),
    );
    expect(withoutRef).toEqual(["publish-vscode"]);
  });

  test("contains neither github.sha nor GITHUB_SHA", () => {
    expect(text).not.toMatch(/github\.sha/);
    expect(text).not.toMatch(/GITHUB_SHA/);
  });
});

describe("shared workflow pins", () => {
  const pins = (file: string): string[] =>
    codeLines(text).flatMap((line) =>
      line.includes(`${file}@`)
        ? [/@(\S+)/.exec(line.slice(line.indexOf(`${file}@`)))?.[1] ?? ""]
        : [],
    );

  test("each is pinned exactly once, to a full commit SHA", () => {
    for (const file of ["release-prepare.yml", "release-publish.yml"]) {
      const found = pins(file);
      expect(found).toHaveLength(1);
      expect(found[0]).toMatch(/^[0-9a-f]{40}$/);
    }
  });

  test("both are pinned to the same commit", () => {
    expect(pins("release-prepare.yml")).toEqual(pins("release-publish.yml"));
  });
});

describe("the switch step proves the released commit is on main", () => {
  const sandboxes: string[] = [];
  afterEach(async () => {
    await Promise.all(
      sandboxes
        .splice(0)
        .map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  /** Runs a command in `cwd` with an isolated git identity and no signing. */
  function sh(cwd: string, cmd: string, args: string[], env = {}) {
    return spawnSync(cmd, args, {
      cwd,
      encoding: "utf8",
      env: {
        PATH: process.env["PATH"] ?? "",
        HOME: cwd,
        GIT_CONFIG_NOSYSTEM: "1",
        ...env,
      },
    });
  }

  function git(cwd: string, ...args: string[]): string {
    const result = sh(cwd, "git", [
      "-c",
      "commit.gpgsign=false",
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      ...args,
    ]);
    if (result.status !== 0) throw new Error(result.stderr);
    return result.stdout.trim();
  }

  /** main has two commits; `side` branches from the first and is not on main. */
  async function makeRepo() {
    const dir = await mkdtemp(join(tmpdir(), "m3l-release-"));
    sandboxes.push(dir);
    git(dir, "init", "-b", "main");
    git(dir, "commit", "--allow-empty", "-m", "one");
    const first = git(dir, "rev-parse", "HEAD");
    git(dir, "commit", "--allow-empty", "-m", "two");
    const tip = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "-b", "side", first);
    git(dir, "commit", "--allow-empty", "-m", "side");
    const side = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "main");
    return { dir, first, tip, side };
  }

  function runSwitch(job: string, dir: string, sha: string) {
    const step = jobSteps(text, job)[stepIndex(text, job, SWITCH_STEP)];
    if (!step) throw new Error(`no switch step in ${job}`);
    return sh(dir, "bash", ["-e", "-c", runScript(step)], {
      RELEASED_SHA: sha,
    });
  }

  describe.each(["pack", "vsix"])("%s", (job) => {
    test("an ancestor of main is checked out", async () => {
      const { dir, first, tip } = await makeRepo();
      expect(tip).not.toBe(first);
      expect(runSwitch(job, dir, first).status).toBe(0);
      expect(git(dir, "rev-parse", "HEAD")).toBe(first);
    });

    test("the tip of main is checked out", async () => {
      const { dir, tip } = await makeRepo();
      expect(runSwitch(job, dir, tip).status).toBe(0);
      expect(git(dir, "rev-parse", "HEAD")).toBe(tip);
    });

    test("a commit that is not on main is refused", async () => {
      const { dir, tip, side } = await makeRepo();
      expect(runSwitch(job, dir, side).status).not.toBe(0);
      expect(git(dir, "rev-parse", "HEAD")).toBe(tip);
      expect(git(dir, "symbolic-ref", "--short", "HEAD")).toBe("main");
    });

    test.each([
      ["empty", () => ""],
      ["a branch name", () => "main"],
      ["an abbreviated sha of an ancestor", (r: string) => r.slice(0, 7)],
    ])("%s is refused as a malformed sha", async (_name, make) => {
      const { dir, first, tip } = await makeRepo();
      expect(runSwitch(job, dir, make(first)).status).not.toBe(0);
      expect(git(dir, "rev-parse", "HEAD")).toBe(tip);
      expect(git(dir, "symbolic-ref", "--short", "HEAD")).toBe("main");
    });
  });
});
