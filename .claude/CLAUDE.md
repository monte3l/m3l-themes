# CLAUDE.md

m3l-themes generates editor, terminal and code-block themes from the m3l-design tokens.

- Theme files are generated. Change the generator, never a generated file.
- `design/` is a vendored copy of m3l-design, never edited by hand. Re-sync it with `bin/sync-design.sh <tag> <path-to-m3l-themes>`, run from an m3l-design checkout: the script lives in m3l-design, not in this repository.

Read @../docs/design.md before changing behaviour. Decision 0002 (the generator) stays in `docs/decisions/`. The other decision records are in the owners' private Confluence space, under page 5308438. A cloud session reads them through the Atlassian connector; a local one cannot, so `docs/design.md` and the README restate what each decision means for the code.

## Setup

A project-scope `enabledPlugins` entry in `.claude/settings.json` does not load a plugin until each clone installs it. Run `claude plugin install <id> --scope project` once per clone for each plugin listed there, then `/reload-plugins`. The `m3l-*` plugins from the `monte3l` marketplace stay out of `.claude/settings.json`: each contributor who wants one runs `claude plugin install <name>@monte3l --scope local`, which enables it in the uncommitted `.claude/settings.local.json` for that clone only. The `subagent-rows` mod under `.claude/skills/` loads without an install, after the workspace-trust check.

## Tech Stack

TypeScript, `strict: true`, ESM only (`"type": "module"`), compiled with `tsc`, no bundler by default. Package manager: `pnpm`. Node 22.13 or later (`.node-version`, 26, is the authority, and `check:node-version` gates drift). The generator is Terrazzo, with one plugin per target (`docs/decisions/0002-generator-terrazzo.md`).

## Commands

Run any task with `pnpm <script>`.

| Script                         | What it does                                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm build`                   | `tsc -b tsconfig.build.json`, then `tz build` (Terrazzo), which together emit `dist/`                                                                                     |
| `pnpm package:vsix`            | Packages the VS Code extension as a `.vsix` from the built themes, without publishing                                                                                     |
| `pnpm typecheck`               | `tsc -b --force` over the tooling project (src and tests)                                                                                                                 |
| `pnpm lint`                    | ESLint over the whole repository                                                                                                                                          |
| `pnpm format` / `format:check` | Prettier write or check                                                                                                                                                   |
| `pnpm test` / `test:coverage`  | Vitest, with or without the coverage gate                                                                                                                                 |
| `pnpm knip`                    | Unused-dependency and unused-export hygiene                                                                                                                               |
| `pnpm check:exports`           | publint and are-the-types-wrong against a packed tarball                                                                                                                  |
| `pnpm check:node-version`      | `.node-version` is authoritative, and a hardcoded pin in CI is forbidden                                                                                                  |
| `pnpm check:contrast`          | Builds, then checks text colours reach 4.5:1 and file icon colours 3:1, in both themes                                                                                    |
| `pnpm verify`                  | Every gate above plus the `harness` and `toolchain` graders, in `bin/lib/verify-steps.mjs` order. The contrast and vsix steps come from `bin/lib/verify-steps.packs.json` |
| `pnpm prepare`                 | Installs the lefthook git hooks                                                                                                                                           |

The repository publishes no docs site. `node bin/check-docs.mjs`, the `docs` step of `pnpm verify`, runs the docs-versus-code parity modules (`bin/doc-parity.mjs`) and checks `design/` against its `SHA256SUMS`.

CI runs the same steps as six parallel lanes in `.github/workflows/verify.yml` (format, lint, typecheck, build, test and docs), plus the `node-lts-1` and `node-lts-2` lanes that run on the older Node LTS lines, and the `verify` job aggregates them. Run `pnpm verify` before considering any task done, because it reproduces CI locally.

## Conventions

- Commit with `git commit -s`, signed, as a Conventional Commit. The `main` ruleset rejects anything else. `bin/lint-commit.mjs` enforces the format at `commit-msg`, after `bin/strip-claude-trailers.mjs` removes harness-injected `Claude-*` trailers. See `.claude/skills/writing-commits/SKILL.md`.
- Work in a worktree off a freshly fetched `origin/main`, never in the main checkout. `.claude/hooks/guard-shared-checkout.mjs` blocks edits and commits there. Name the branch `feat/<slug>`, `fix/<slug>` or `chore/<slug>`. Run `.claude/skills/starting-work/SKILL.md` before beginning change-work.
- Never `git push --force` a shared branch.
- Markdown follows m3l-design: bold, never italics, GitHub alerts matched to severity, plain sentences, tables for tabular data.

## Architecture & Decisions

The npm package `@monte3l/themes` has no library entry point. Its public surface is the `exports` map in `package.json` (the two VS Code theme JSON files, which shiki also loads, and `package.json`) and the `m3l-themes` bin (`dist/install/bin.js`), which installs the Ghostty, iTerm2 and Windows Terminal themes. `files` ships `dist/install/*.js` and the `vscode`, `ghostty`, `iterm2` and `windows-terminal` folders under `dist/themes/`. `release.yml` packs it in `pack` and stages it on npm in `publish`, and npm's trusted publisher is bound to that file name, so never rename or move it.

## Agent Operating Model

**Hub-and-spoke**: the hub plans and dispatches to spokes, and never writes `src/` or test code itself. This is enforced by `.claude/hooks/guard-hub-src-writes.mjs` and `disallowedTools: Agent` on every spoke. For a piece of work with a clear contract:

1. `.claude/agents/test-author.md` writes failing tests from the contract (RED phase) and confirms they fail for the right reason.
2. `.claude/agents/code-implementer.md` makes them pass with the minimal correct implementation, then refactors while green (GREEN phase).
3. Read-only review spokes run in parallel over the diff: `.claude/agents/code-reviewer.md` always, and `.claude/agents/silent-failure-hunter.md` when the diff has error-handling paths. Must-fix findings route back to `code-implementer`, and the loop repeats until clean.

`.claude/agents/Explore.md` is a fast read-only search agent for locating files and symbols.

Skills, each at `.claude/skills/<name>/SKILL.md`:

| Skill                                                                    | Use                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `starting-work`                                                          | Pre-work gate: picks the worktree and whether a PR is needed |
| `writing-commits`                                                        | Drafts a Conventional Commit from the staged diff            |
| `creating-prs`                                                           | Verifies gates, pushes, opens the PR and picks a merge path  |
| `triaging-ci`                                                            | Diagnoses a failed CI run and proposes fixes                 |
| `finishing-work`                                                         | Post-merge cleanup: branches, refs, work log                 |
| `typescript-guidance`, `harness-guidance`                                | Live research and refresh sweeps (see Freshness)             |
| `reviewing-dependabot-prs`, `triaging-scan-alerts`, `watching-pr-checks` | GitHub operations through the `gh` CLI                       |
| `working-tracker-items`                                                  | Works one Jira `M3L` item from reading to close-out          |

**The guards raise the bar; they are not a proof.** The hook screens `Bash` only for visible writes into `src/` and `tests/`, and an indirect write (a script, `eval`, a formatter, `git rm`) gets past it. A managed deployment or an installed mod can disable the guards without a trace: on a machine you don't control, check `/status` ("Setting sources") and `/plugin`. A call counts as a writer spoke only with both `agent_type` and `agent_id`, so a fork subagent is treated as the hub unless its payload reports a writer `agent_type`. To override deliberately, run the command yourself with the `!` prefix at the Claude Code prompt, or edit the hook's registration in `.claude/settings.json`.

Every registered guard but the two style guards (`guard-js-extension`, `guard-no-commonjs`, which stay fail-open) carries `"onFailure": "block"` (Claude Code 2.1.295 or later), so a hook that fails blocks the call, and a missing `node` blocks every `Bash` call until fixed. `.claude/hooks/guard-git-push-signed.mjs` imports `bin/lib/signed-range.mjs`: refresh the two files together. `permissions.deny` blocks reading secrets and editing lock files and `.git/`, but not `grep -r` or a script that opens the file itself. A session in auto, `acceptEdits` or `bypassPermissions` mode overrides a spoke's `permissionMode`, so the hooks, not `permissionMode`, bound a spoke.

Dispatch sizing and recovery: `.claude/rules/agent-dispatch.md`. Guard limits and overrides: `.claude/rules/guard-limits.md`. Both auto-load when editing `.claude/skills/**` or `.claude/agents/**`.

## Coding, errors & tests

Path-scoped rules auto-load on matching files, and a rule with no `paths` loads in every session:

| Files                                    | Rule                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| `src/**`                                 | `.claude/rules/src.md`                                                    |
| `**/tests/**`, `**/*.test.ts`            | `.claude/rules/tests.md`                                                  |
| `src/**`, `**/tests/**`                  | `.claude/rules/refactoring.md` (behavior-preserving changes)              |
| `.claude/skills/**`, `.claude/agents/**` | `.claude/rules/agent-dispatch.md`                                         |
| `.claude/skills/**`, `.claude/agents/**` | `.claude/rules/guard-limits.md`                                           |
| Every file (no `paths`)                  | `.claude/rules/sandbox-tests.md` (synced from the org, never edited here) |

## Security

Never log secrets, tokens, or caller data. Validate external input at the public API boundary. `.claude/hooks/guard-secret-writes.mjs` blocks writing a real secret to disk at edit time, and it also blocks a `Bash` command it cannot read completely. If an ordinary read-only pipeline trips it, rewrite the command as plain separate steps and do not weaken the guard.

## Definition of Done

`pnpm verify` passes. A public API change carries a Conventional Commit with the correct semver impact, and new or changed exports have TSDoc and tests. If you touched the harness itself (hooks, agents, skills, rules, `settings.json`), the `harness` step (`bin/check-harness.mjs`) must stay green: it fails on broken wiring and only warns on quality. The `toolchain` step (`bin/check-toolchain.mjs`) must stay green too when you touch the TypeScript toolchain (`tsconfig*.json`, `eslint.config.js`, `vitest.config.ts`, `bin/lib/verify-steps.mjs`, the toolchain pins in `package.json`). Never silence a grader by deleting the check or lowering a threshold. Fix the config it points at.

## Forbidden Patterns

**Enforced at write time by hooks:** CommonJS constructs (`require`, `module.exports`, `__dirname`, `__filename`), a missing `.js` extension on a relative import, a hand-edit to `dist/` or `coverage/`, a write to the main checkout, a real secret written to disk, a `git commit` without `-s` (`require-signoff.sh`), shell syntax that fails under zsh (`guard-shell-portability`), a mutating `Bash` call from a read-only spoke (`guard-readonly-bash`), an unsigned `git push` when `commit.gpgsign` is on, and a `run_in_background` Bash call stacked with a shell-level detach construct.

**No automated guard, so they need conscious care:** no `any` in the public API, never swallow an error silently, no top-level side effects, and never `git push --force`.

## Gotchas

<!-- Add a line here each time Claude gets something wrong twice: what it did, what is true. -->

## Freshness

The toolchain and harness were last checked against upstream when `/customize` ran. Run its guidance pass, or `.claude/skills/typescript-guidance/SKILL.md` and `.claude/skills/harness-guidance/SKILL.md` directly in refresh mode, periodically to sweep against current guidance. The `gaps` mode recommends tooling the project doesn't have yet. See `docs/research/typescript-refresh.md` and `docs/research/harness-refresh.md` for the living trackers.
