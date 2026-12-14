---
paths:
  - ".claude/skills/**"
  - ".claude/agents/**"
---

# Guard limits and overrides

> The detail behind the guard paragraphs in CLAUDE.md's Agent Operating Model,
> split from `.claude/rules/agent-dispatch.md`. How to override a guard
> deliberately is in CLAUDE.md.

Sources: [hooks](https://code.claude.com/docs/en/hooks),
[hooks guide](https://code.claude.com/docs/en/hooks-guide),
[managed settings](https://code.claude.com/docs/en/managed-settings),
[mods events](https://code.claude.com/docs/en/plugins/mods/events),
[permissions](https://code.claude.com/docs/en/permissions#precedence-among-rules-hooks-and-mods),
[sub-agents](https://code.claude.com/docs/en/sub-agents) and
[agent teams](https://code.claude.com/docs/en/agent-teams).

- **The `Bash` screen is conservative.** A Monitor command reaches the hook as
  `Bash` (probed on Claude Code 2.1.318). `guard-hub-src-writes.mjs` blocks
  redirects, `tee`, `sed -i`, `cp`/`mv` into a guarded path, an interpreter
  snippet that writes there, and a copy, move or removal of a parent
  (`rsync -a /tmp/x/ ./`, `rm -rf .`). It cannot see an interpreter running a
  script from a project file, an `eval`, a computed path, a parent of the
  project root (`rm -rf ..`), a workspace container below the project root, a
  build step, a formatter or fixer (`prettier --write`, `eslint --fix`),
  `git rm`/`git mv`, `find -exec`, `xargs` with a computed operand,
  `tar`/`curl -o`, or a very long interpreter call (allowed with a stderr
  note).
- **Managed settings outrank every project file.** A `managed-settings.json`
  file, an MDM policy or a console-managed policy has no project-level
  override, and `allowManagedHooksOnly` and `allowManagedPermissionRulesOnly`
  mean only managed hooks run and only managed permission rules apply. The
  file lives outside any working tree, so nothing here can detect it. On a
  machine you don't control, run `/status` and read its "Setting sources"
  line: if `guard-hub-src-writes.mjs` and `guard-shared-checkout.mjs` aren't
  running, treat hub-and-spoke as an unenforced checklist.
- **An installed mod sits below managed settings and above project hooks.**
  Project `PreToolUse` hooks run only after the last mod calls `next`, so a mod
  that answers `tool.call` without it stops them running. A mod's `tool.check`
  answers after the hooks: with managed settings or a Team or Enterprise
  `/login` a call a `PreToolUse` hook blocked stays blocked, and with neither
  the mod can approve it. Check `/plugin` alongside `/status`.
- **Who counts as a writer.** The guard needs a writer-spoke `agent_type` and a
  non-empty `agent_id`. A fork subagent (on by default in every surface since
  Claude Code 2.1.302) is not a writer spoke, so unless its payload reports a
  writer `agent_type` it is treated as the hub (the docs don't say what a
  fork's payload carries). At the depth limit a fork's `Agent` tool returns an error. With agent teams on, an in-process
  teammate has a documented `agent_id`; one built from a writer definition that
  also reports that `agent_type` passes as a writer. A split-pane teammate does
  not get `disallowedTools` (only an in-process one does), so every spoke's
  `tools` list also omits `Agent`.
- **What `onFailure: "block"` covers.** A failure is a hook that cannot start,
  times out, exits with any code other than 0 or 2, or prints invalid JSON. It
  has no effect on `Stop`, `SubagentStop`, `TaskCompleted`, `TeammateIdle` or
  async hooks. A deliberate `exit 0` is not a failure, so
  `guard-secret-writes`, `guard-git-push-signed` and `guard-double-background`
  exit 2 themselves on a payload that is not a JSON object; the two style
  guards (`guard-js-extension`, `guard-no-commonjs`) stay fail-open and handle
  bad input by exiting 0. Because `guard-hub-src-writes`,
  `guard-git-push-signed` and `guard-double-background` are also on `Bash`, a
  missing `node` blocks every `Bash` call until fixed (run the command with the
  `!` prefix to get past it). The push guard keeps one exception: when it
  cannot work out the outgoing range it lets the push go, because the remote's
  signed-commit rule is the authoritative layer. It runs git only in the
  project's own repository, its worktrees and `CLAUDE_PROJECT_DIR`, so a push
  aimed at another repository goes unvetted. It and `bin/lib/signed-range.mjs`
  are one unit: with the helper missing or older, a command that looks like a
  `git push` is blocked and every other command passes. These guards are
  local, best-effort checks and not a security boundary: a command built at
  run time (a variable, a sourced script) or a secret split over several lines
  gets past them, and the remote's signed-commit rule, secret scanning and the
  DCO check are what hold.
- **What `permissions.deny` covers.** It blocks reading `.env`, `.env.*`,
  `secrets/`, `credentials.json` and `secrets.yaml` (which also covers `cat`,
  `head` and `tail` on them in `Bash`) and editing `pnpm-lock.yaml`,
  `package-lock.json`, `yarn.lock` and the repository's `.git/` directory. It
  does not cover `grep -r`, a script that opens the file itself, a subprocess
  such as `pnpm install` rewriting the lock file, or a linked worktree, where
  `.git` is a file.
- **A hook that visibly fails to fire may be an Enterprise-managed override,
  not a bug in the hook.** If `guard-hub-src-writes.mjs`/
  `guard-shared-checkout.mjs` let a top-level `src/`/`tests/` write through
  unblocked, check `/status`'s "Setting sources" line for a managed source
  before debugging the hook script itself -- a managed `allowManagedHooksOnly`
  policy (see "Managed settings outrank every project file" above) means only managed hooks
  run, with no repo-visible signal that it's active.
