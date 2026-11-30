# Customization report

Generated 2026-11-30 by `/customize` (adopt mode) on branch `chore/adopt-groundwork`, from m3l-groundwork 1.6.2 (inventory schema 6).

## Interview

| Question | Answer | Status |
| --- | --- | --- |
| Project kind | library | Asked without a pre-selected answer: the repository has no `package.json` or plugin manifest to infer it from. |
| Runtime target | Node | Confirmed |
| Tests mandatory in the pre-push gate | Yes | Confirmed |
| CI depth | Standard | Confirmed |
| Agents kept | All five: `Explore`, `test-author`, `code-implementer`, `code-reviewer`, `silent-failure-hunter` | Confirmed |
| Status line theme | m3l-design | Confirmed: `env.GROUNDWORK_STATUSLINE_THEME=m3l-design` |

## What Step 0 found that the CLI report missed

- **`verify` failed on every pull request.** `verify.yml` was a placeholder that ran `exit 1`, and `verify` is the check the `main` ruleset requires, so nothing could merge.
- **The baseline `ci.yml` would have added a second check named `verify`.** Its lanes were folded into `verify.yml` instead.
- **The survey missed `.claude/hooks/require-signoff.sh`.** It lists five hooks and there are six. The script is registered and working, and it is kept.
- **A root `CLAUDE.md` would have clashed with `.claude/CLAUDE.md`.** The baseline one says feature branches off `main` and `pnpm`, while the project says worktrees off `origin/main` and `git commit -s`.
- **Several baseline hooks overlap with or contradict the project's.** `guard-branch-isolation` duplicates the stricter `guard-shared-checkout`. `inject-decision-gate` tells the agent to branch `feat/<slug>` off `main`.
- **There was no `.gitignore`.**
- **`guard-secret-writes` (the project's copy) blocks ordinary read-only pipelines.** It stopped a plain `grep -E` and a `sed | grep` during this run. Not patched here, because it is an org starter; it is worth reporting upstream.
- **The docs kit rejects untracked-by-config Markdown.** Every new `.md` outside `.claude/**` must be a page or be excluded in `docs.config.mjs`.
- **`design/` is a vendored m3l-design v1.6.0 copy.** It has no syntax or ANSI colour roles.

The divergent files (`.node-version`, `dependabot.yml`, the dependency-review files, `README.md`, the two hooks and `settings.json`) have no `.staged` copy, because the CLI stages only absent files. Their baseline versions were read from `inventory.templateRoot`, which sat in the `npx` cache and could have been pruned.

## Round 1: what changed

**Installed from the staged baseline (58 of 63 files):**

- the TypeScript toolchain: `package.json`, `pnpm-workspace.yaml`, `.npmrc`, the three `tsconfig` files, `eslint.config.js`, `vitest.config.ts`, `knip.json`, the Prettier files, `commitlint.config.js` and `lefthook.yml`, plus placeholder `src/index.ts` and `tests/index.test.ts`;
- all of `bin/` (`verify.mjs`, the `check-*` gates, `lint-commit`, `strip-claude-trailers` and their libraries);
- `.gitignore`;
- the five agents, four rules and seven skills, including both guidance skills with their `references/`;
- five hooks: `guard-hub-src-writes`, `guard-protected-paths`, `guard-js-extension`, `guard-no-commonjs` and `post-edit-verify`;
- `docs/research/{typescript,harness}-refresh.md`.

**Dropped (`round1.dropped`):**

| File | Reason |
| --- | --- |
| `CLAUDE.md` (root) | Would load beside `.claude/CLAUDE.md` and contradict it. Its content was merged into `.claude/CLAUDE.md`. |
| `.claude/hooks/guard-branch-isolation.mjs` | `guard-shared-checkout` is stricter and already covers it. |
| `.claude/hooks/inject-decision-gate.mjs` | Contradicts the worktree-off-`origin/main` flow. |
| `.github/workflows/ci.yml` | Its lanes are in `verify.yml`. |
| `.github/workflows/security-audit.yml` | Skipped at standard CI depth. |

**Conflicts resolved:**

| File | Resolution |
| --- | --- |
| `.node-version` | Took the baseline's 26 (the owner chose Node 26). `engines.node` is `>=26`. |
| `.claude/settings.json` | Merged: every existing key and all eight registrations kept, then added `permissions.deny`, five baseline hooks, the three packs' wiring, `enabledPlugins`, `env` and `statusLine`. |
| `guard-git-push-signed.mjs`, `guard-secret-writes.mjs` | Kept the project's. |
| `dependabot.yml`, `workflows/dependency-review.yml` | Kept the project's. |
| `dependency-review-config.yml` | Kept the project's, and added the baseline's `lightningcss*` exemptions so the first lockfile PR passes. |
| `README.md` | Kept the project's. Node 26, pnpm, `pnpm install` and `pnpm verify` were added. |

**Edited by hand to fit this project:**

- `verify.yml` now has `format`, `lint`, `typecheck`, `build`, `test` and a `docs` lane (the docs kit's `--check`), all aggregated by the one `verify` job.
- `.claude/CLAUDE.md` is the merged file, with every rule named by its full path.
- `commitlint.config.js` now enforces the `Signed-off-by:` trailer (the baseline ships it commented out), because the `DCO sign-off` check requires it.
- `docs.config.mjs` excludes `docs/research/**` and `.groundwork/**`.
- `.prettierignore` and `eslint.config.js` skip the vendored `design/`. `.prettierignore` also skips the org-blueprint copies (`guard-shared-checkout.mjs`, `docs-live.yml`, `docs.config.mjs`, `SECURITY.md`, `docs/decisions/README.md`, `knowledge/`). Reformatting them would stop the org template sync refreshing them. Run `prettier --write` on them instead if you would rather own them.
- `eslint.config.js` gives `tools/**/*.mjs` Node globals. `knip.json` lists `wrangler` as an external binary (it belongs to `tools/deploy`).

**Tailored prose:** `.claude/CLAUDE.md`, `.claude/skills/starting-work/SKILL.md` (worktree off a freshly fetched `origin/main`), `.claude/skills/writing-commits/SKILL.md` (`git commit -s` always), and `.claude/rules/agent-dispatch.md` (names `guard-shared-checkout`).

## Packs installed

| Pack | Wired |
| --- | --- |
| `github` | Three skills: `reviewing-dependabot-prs`, `triaging-scan-alerts`, `watching-pr-checks`. No hook wiring. |
| `statusline` | `statusline.mjs`, `statusline-layout.mjs`, the `subagent-rows` mod and the `statusLine` key. |
| `harness-extras` | `PreCompact` and `SessionStart` handoff hooks, and `guard-readonly-bash.mjs` (with `bin/lib/agent-roster.mjs`). `guard-shell-portability` was already registered identically, so that wiring was skipped. |

Not installed: `claude-github` (needs a secret and spends API credits), `frontend`, `service`, `quality` (declined), `worktrees`. `publishing` and `licensing` are fresh-only and the repository already has release-please and REUSE. `supply-chain` would only replace the existing `gitleaks.yml` and `scorecard.yml`. `recommendPacks(library)` also recommends `publishing`, `licensing`, `quality` and `supply-chain`, and your choices stand.

## Round 2: guidance sweeps

Both sweeps ran with all five fixed facets. Because the new skills were not registered mid-session, their `SKILL.md` files were followed directly, and the trackers were updated by hand.

**Where the findings disagreed with what Rounds 0 and 1 shipped:**

| Finding | Source | Action |
| --- | --- | --- |
| `@docs/design.md` in `.claude/CLAUDE.md` resolved to a path that does not exist. | https://code.claude.com/docs/en/memory | **Applied**: `@../docs/design.md`. Confirmed working. |
| `dist/.tsbuildinfo` shipped in the package tarball (baseline `package.json` and `tsconfig.build.json`). | `pnpm pack --dry-run`; https://publint.dev/rules | **Applied**: `!dist/.tsbuildinfo` in `files`. |
| `package.json` had no `license` field beside an MIT `LICENSE`. | https://publint.dev/rules | **Applied**: `"license": "MIT"`. |
| `guard-readonly-bash.mjs` failed open. The baseline's two style hooks do the same. | https://code.claude.com/docs/en/hooks | **Applied to `guard-readonly-bash` only**, by your decision. The style hooks were declined. |
| Project-scope `enabledPlugins` do not load until each clone installs them. | https://code.claude.com/docs/en/plugins/loading | **Applied**: a Setup section in `.claude/CLAUDE.md`. |
| The baseline pins `typescript ^6.0.3` while upstream stable is 7.0.2. | https://typescript-eslint.io/users/dependency-versions/ | **Held on purpose**: typescript-eslint supports `<6.1.0`. |

The remaining findings are deferred or optional and are listed in the trackers' outstanding-drift tables. No finding undid an interview answer.

**Trackers:**

| Tracker | State |
| --- | --- |
| `docs/research/typescript-refresh.md` | `last-verified=2026-11-30 typescript-version=7.0.2`. Open items: no `default`/`module-sync` export condition, maps shipping without `src`, the unwired Vitest reporter, and three optional items. |
| `docs/research/harness-refresh.md` | `last-verified=2026-11-30 claude-code-version=2.1.332`. Changelog read back to 2.1.327 only. Open items: `sudo git` against the `if` filter, `*.ts` matching, `sandbox`, and `clear`/`fork` session matchers. |

## Final gate

- **`pnpm verify`: pass** (exit 0). The format, lint, harness, toolchain, knip, typecheck, build, test with coverage, exports and Node-pin steps all passed.
- **`node bin/check-harness.mjs`: pass.** 63 structural checks, 100% over 79 rubric checks, and `claude plugin validate` clean.
- **Not exercised:**
  - **Node 26.** The local Node is 24. `engine-strict` did not stop the install and the pin check passed, but the gates ran under Node 24.
  - **The `post-edit-verify` hook itself.** Its formatter, linter and typecheck commands ran through `pnpm verify`, not through the hook.
  - **CI.** `verify.yml` has not run on GitHub yet.

## Needs a human read

- **`.claude/CLAUDE.md`, `starting-work`, `writing-commits`, `agent-dispatch.md`**: tailored by hand, not mechanically retargeted. No file was mechanically retargeted, so `round1.mechanicallyRetargeted` is empty.
- **`.prettierignore` carve-outs**: the org-blueprint files listed above are ignored by Prettier on the judgement that they are verbatim org copies. Confirm that is right.
- **`guard-protected-paths`**: it covers `dist/` and `coverage/` only. Add the generated-theme output directory once the generator decides where it writes.
- **`.claude/skills/*/references/`**: left with their upstream `pnpm` text, since they document upstream tools.

## Assumed, not answered

- **Plugins 8–10 of the plugin offer** (`claude-code-setup`, `agent-sdk-dev`, `mcp-server-dev`): the question was left unanswered. The fallback is **none enabled**.
- **Domain-map classification** (`classifyPath` over the project's config files) was **not run**, so no `uncovered` coverage gap was checked for.

## Plugins

**Enabled** (each needs a local install, once per clone):

```sh
claude plugin install context7@claude-plugins-official --scope project
claude plugin install typescript-lsp@claude-plugins-official --scope project
claude plugin install claude-md-management@claude-plugins-official --scope project
claude plugin install github@claude-plugins-official --scope project
claude plugin install claude-security@claude-plugins-official --scope project
```

**Declined:** `security-guidance`, `skill-creator`.

**Prerequisites still to satisfy:**

- `typescript-language-server` on `PATH` (for `typescript-lsp`), for example `pnpm add -g typescript-language-server typescript`.
- Python 3.9 or later on `PATH` (for `claude-security`).

**Status line theme:** set to `m3l-design` in `.claude/settings.json`.

## Follow-ups

- **Commit `pnpm-lock.yaml`.** `pnpm install` created it, and `verify.yml` runs `pnpm install --frozen-lockfile`, so CI fails without it.
- **`pnpm install` registered the lefthook git hooks.** They live in the shared `.git/hooks`, so the main checkout is affected too.
- **Dependabot grouping (not applied in adopt mode).** `.github/dependabot.yml` has no root `npm` entry, only `/tools/deploy`. Paste this once the lockfile is merged:

  ```yaml
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    cooldown:
      default-days: 7
    commit-message:
      prefix: "chore"
    labels:
      - "dependencies"
    groups:
      dev-dependencies:
        dependency-type: "development"
        update-types: ["minor", "patch"]
      prod-dependencies:
        dependency-type: "production"
        update-types: ["minor", "patch"]
  ```

  Dependabot support for pnpm 12 is **unconfirmed**: check the first Dependabot PR. The project uses no `catalogs` or workspace `overrides`, so the known open issues about those do not apply. Also ignore the `typescript` major there until typescript-eslint supports 7.x.
- **Org secrets and environments**: `GITLEAKS_LICENSE`, `RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY`, the `docs-cloudflare` and `env-janitor` environments and their secrets, and the `JANITOR_APP_*` app.
- **`release-please-config.json` still has placeholders** (`packages/REPLACE-WITH-PACKAGE-DIRECTORY`, a `node-workspace` plugin, and a manifest key of `"."`).
- **`bin/sync-design.sh` is referenced by `CLAUDE.md` and `design/README.md` but lives only in the m3l-design checkout.**
- **m3l-design v1.6.0 has no syntax or ANSI colour roles**, which the generator will need.
- **`guard-secret-writes` false positives** on ordinary read-only pipelines: report upstream in monte3l/.github.
- **Notifications:** Claude Code sends a desktop notification by itself only in Ghostty, Kitty and iTerm2. In another terminal, set `"preferredNotifChannel": "terminal_bell"` in `~/.claude/settings.json`, or add a `Notification` hook.
- **Fewer permission prompts:** after a few sessions, run `/fewer-permission-prompts`. The baseline ships no allowlist because it cannot know the project's commands in advance.
