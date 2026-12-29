# CLAUDE.md

<!-- The sections follow blueprint/claude-md-reference.md in monte3l/.github, which says when each
one earns its lines. Claude Code strips these comments, so they cost no context. -->

m3l-themes generates editor, terminal and code-block themes from the m3l-design tokens.

Read @../docs/design.md before changing behaviour. Decision 0002 (the generator) stays in
`docs/decisions/`. The other decision records are in the owners' private Confluence space, under
page 5308438. A cloud session reads them through the Atlassian connector; a local one cannot, so
`docs/design.md` and the README restate what each decision means for the code.

## Tech stack

- TypeScript with `strict: true`, ESM only, compiled with `tsc`. No bundler by default.
- The generator is Terrazzo, with one plugin per target (`docs/decisions/0002-generator-terrazzo.md`).
- pnpm only. Node 22.13 or later (`engines`). `.node-version` is the authority for development and
  CI, and `pnpm check:node-version` fails a workflow that hardcodes a version number.

## Environment setup

```bash
pnpm install   # dependencies, and the lefthook git hooks through `prepare`
```

A project-scope `enabledPlugins` entry in `.claude/settings.json` does not load a plugin until each
clone installs it. Run `claude plugin install <id> --scope project` once per clone for each plugin
listed there, then `/reload-plugins`. The `m3l-*` plugins from the `monte3l` marketplace stay out of
`.claude/settings.json`: each contributor who wants one runs
`claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted
`.claude/settings.local.json` for that clone only. The `subagent-rows` mod under `.claude/skills/`
loads without an install, after the workspace-trust check.

## Commands

| Command                                          | What it does                                                                                                                         | When                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `pnpm verify`                                    | Every check below, in `bin/lib/verify-steps.mjs` order. The contrast, vsix and docs steps come from `verify-steps.packs.json`        | Before a task is done                     |
| `node bin/verify.mjs --group lint`               | One group of those steps: `format`, `lint`, `typecheck`, `build` or `test`                                                           | To reproduce a red CI lane                |
| `pnpm exec vitest run tests/shiki-theme.test.ts` | One test file, without the coverage floor                                                                                            | While you work                            |
| `pnpm test`, `pnpm test:coverage`                | Vitest, without and with the coverage gate                                                                                           | After a change to `src/` or `tests/`      |
| `pnpm typecheck`                                 | `tsc -b --force` over the tooling project (src and tests)                                                                            | After a change to a type                  |
| `pnpm build`                                     | `tsc -b tsconfig.build.json`, then `tz build` (Terrazzo), which together emit `dist/`                                                | After a change to a generator             |
| `pnpm lint`                                      | ESLint over the whole repository                                                                                                     | While you work                            |
| `pnpm format`, `pnpm format:check`               | Prettier, write and check                                                                                                            | While you work                            |
| `pnpm knip`                                      | Finds unused dependencies and unused exports                                                                                         | After a change to an export or dependency |
| `pnpm check:contrast`                            | Builds, then checks that text colours reach 4.5:1 and file icon colours 3:1, in both themes                                          | After a change to a colour or a mapping   |
| `pnpm check:exports`                             | publint and are-the-types-wrong against a packed tarball                                                                             | After a change to `exports` or `files`    |
| `pnpm check:node-version`                        | Fails a Node version hardcoded in CI                                                                                                 | After a change to a workflow              |
| `pnpm package:vsix`                              | Packages the VS Code extension as a `.vsix` from the built themes, without publishing                                                | After a change to `vscode/`               |
| `node bin/check-docs.mjs`                        | Compares the README with the code (`bin/doc-parity.mjs`) and `design/` with its `SHA256SUMS`. The repository publishes no docs site  | After a change to the README              |
| `node bin/check-harness.mjs`                     | Grades the harness: fails on broken wiring and only warns on quality                                                                 | After a change to `.claude/`              |
| `node bin/check-toolchain.mjs`                   | Grades `tsconfig*.json`, `eslint.config.js`, `vitest.config.ts`, `bin/lib/verify-steps.mjs` and the toolchain pins in `package.json` | After a change to one of them             |

`.github/workflows/verify.yml` runs the same steps in five parallel lanes, one per group. Two more
lanes run `pnpm verify` on the two older Node LTS lines, and the required `verify` job passes only
when every lane does.

## Conventions

- Theme files are generated. Change the generator, never a generated file, because the next build
  overwrites it. The copies in `ghostty/`, `iterm2/`, `jetbrains/`, `windows-terminal/` and `zed/` are
  committed for download: after a generator change or a design re-sync, run `pnpm build` and copy the
  new files there from `dist/themes/`, as the README shows. A test fails while the two differ.
- `design/` is a vendored copy of m3l-design, never edited by hand. Re-sync it with
  `bin/sync-design.sh <tag> <path-to-m3l-themes>`, run from an m3l-design checkout: the script lives
  in m3l-design, not in this repository.
- The npm package `@monte3l/themes` has no library entry point. Its public surface is the `exports`
  map in `package.json` (the two VS Code theme JSON files, which shiki also loads, and
  `package.json`) and the `m3l-themes` command (`dist/install/bin.js`), which installs the Ghostty,
  iTerm2 and Windows Terminal themes. `files` decides what ships.
- Never rename or move `.github/workflows/release.yml`. The trusted publishers on npm, the VS Code
  Marketplace and Open VSX are bound to that file name, so the next release would fail.
- No top-level side effects in a module. No check catches one.
- Markdown follows m3l-design: bold, never italics, GitHub alerts matched to severity, plain
  sentences, tables for tabular data.

## Error handling

- Never swallow an error silently. No check catches it.
- A runtime failure of the install command is an `InstallError` (`src/install/errors.ts`), with one
  line for the user that names the file involved. Only `run()` in `src/install/cli.ts` turns an error
  into an exit code.

## Testing

- New or changed exports have tests and TSDoc. Write the tests first, from the contract.
- The sandbox rules in `.claude/rules/sandbox-tests.md` apply. The template sync keeps that file
  current, so change it in `monte3l/.github`, not here.

## Git workflow

- Commit with `git commit -s`, signed, as a Conventional Commit. The `main` ruleset rejects anything
  else. `bin/lint-commit.mjs` checks the format at `commit-msg`, after `bin/strip-claude-trailers.mjs`
  removes the `Claude-*` trailers that the harness adds.
- A change to the public surface has a Conventional Commit with the correct semver impact.
- Work in a worktree off a freshly fetched `origin/main`, never in the main checkout, where
  `.claude/hooks/guard-shared-checkout.mjs` blocks edits and commits. Name the branch `feat/<slug>`,
  `fix/<slug>` or `chore/<slug>`. Run the `starting-work` skill before beginning change-work.
- Never `git push --force` a shared branch. No hook here stops it.

## Agent Operating Model

**Hub-and-spoke**: the hub plans and dispatches to spokes, and never writes `src/` or test code
itself: `.claude/hooks/guard-hub-src-writes.mjs` blocks it. `disallowedTools: Agent` on every spoke
only stops a spoke from starting agents of its own. For a piece of work with a clear contract:

1. `test-author` writes failing tests from the contract (RED phase) and confirms they fail for the
   right reason.
2. `code-implementer` makes them pass with the minimal correct implementation, then refactors while
   green (GREEN phase).
3. Read-only review spokes run in parallel over the diff: `code-reviewer` always, and
   `silent-failure-hunter` when the diff has error-handling paths. Must-fix findings go back to
   `code-implementer`, and the loop repeats until clean.

Before you dispatch a spoke, read `.claude/rules/agent-dispatch.md` for sizing and recovery. It loads
by itself only with a file under `.claude/skills/` or `.claude/agents/`.

**The guards raise the bar; they are not a proof.** `.claude/rules/guard-limits.md` has the detail.

- The hook screens `Bash` only for visible writes into `src/` and `tests/`. An indirect write (a
  script, `eval`, a formatter, `git rm`) gets past it.
- A managed deployment or an installed mod can disable the guards without a trace. On a machine you
  don't control, check `/status` ("Setting sources") and `/plugin`.
- A call counts as a writer spoke only with both `agent_type` and `agent_id`, so a fork subagent is
  treated as the hub unless its payload reports a writer `agent_type`.
- A session in auto, `acceptEdits` or `bypassPermissions` mode overrides a spoke's `permissionMode`,
  so the hooks, not `permissionMode`, bound a spoke.
- Every registered guard but the two style guards (`guard-js-extension` and `guard-no-commonjs`,
  which stay fail-open) carries `"onFailure": "block"` (Claude Code 2.1.295 or later), so a hook that
  fails blocks the call.
- `.claude/hooks/guard-git-push-signed.mjs` imports `bin/lib/signed-range.mjs`: refresh the two files
  together.
- To override a guard deliberately, run the command yourself with the `!` prefix at the Claude Code
  prompt, or edit the hook's registration in `.claude/settings.json`.

## Security

- Never log secrets, tokens or caller data.
- Validate external input at the public API boundary.
- `permissions.deny` blocks reading secrets and editing lock files and `.git/`, but it does not stop
  `grep -r` or a script that opens the file itself.

## Definition of done

- `pnpm verify` passes. It reproduces CI locally, on one Node version. If a check cannot run, say
  which one and why.
- Never silence a grader by deleting the check or lowering a threshold. Fix the config it points at.

## Gotchas

<!-- Add a line here each time Claude gets something wrong twice: what it did, what is true.
Remove it when it is fixed. -->

- `.claude/hooks/guard-secret-writes.mjs` blocks writing a real secret to disk, and also blocks a
  `Bash` command it cannot read completely. If an ordinary read-only pipeline trips it, rewrite the
  command as plain separate steps and do not weaken the guard.
- A missing `node` blocks every `Bash` call until it is fixed, because the guards fail closed.
- In the Claude Code sandbox on macOS pnpm fails with `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`,
  because pnpm 12 keeps a lock folder in `/tmp`. Ask a person to run `pnpm install`, once per
  worktree. Put `pnpm_config_pm_on_fail=ignore` in front of any other pnpm command: it then runs with
  the installed pnpm instead of the pinned version.
- In that sandbox the `exports` step of `pnpm verify` fails at `lefthook install`, because the git
  hooks folder is read-only there. Read the `Build` lane in CI for that step instead.

## Freshness

`docs/research/typescript-refresh.md` and `docs/research/harness-refresh.md` record when the toolchain
and the harness were last checked against upstream. To sweep again, run the `typescript-guidance` or
`harness-guidance` skill in refresh mode. The `gaps` mode of `typescript-guidance` recommends tooling
the project doesn't have yet.
