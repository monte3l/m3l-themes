---
name: starting-work
description: >-
  The pre-work decision gate for any task that will change code. Invoke it
  FIRST -- before reading, investigating, or editing anything -- for
  "implement", "build", "add", "fix the bug where ...", "refactor", or any
  request to change behavior, even when the change is unnamed or you have not
  seen the code yet. Inspects git state, recommends a worktree off a freshly
  fetched origin/main with a branch (feat/fix/chore <slug>) and push target,
  and decides whether a PR is required, all confirmed before any write. Skip
  for research and questions that change nothing.
allowed-tools: Bash(git status --porcelain) Bash(git rev-parse --abbrev-ref HEAD) Bash(git rev-parse --git-path hooks) Bash(node --version)
---

# starting-work

This skill is the single place the project answers "where do I do this
work?" before touching anything. `guard-shared-checkout.mjs` hard-blocks
every file edit, and any `git commit`, inside the main checkout, whatever
the branch — that's a backstop, not a plan: if you discover it when a write
is rejected, you're already mid-task. This skill is the workflow half — it
moves the work into a worktree _before_ the block can fire.

## The contract

**Infer and recommend all decisions, then confirm every one with the user in
a single round. Do not write files or create a branch until the user has
confirmed.** The user is always free to override a recommendation; your job
is to make the right default obvious, not to force it.

## Steps

### 1 — Inspect git state (read-only)

```bash
git rev-parse --abbrev-ref HEAD      # branch name; "HEAD" means detached
git status --porcelain               # is the tree already dirty?
```

- The main checkout is never a place to edit, on any branch. A session
  already inside a linked worktree (its path is under `.claude/worktrees/`)
  can work on that worktree's branch. A detached HEAD sitting on the `main`
  commit is treated as `main`.
- **Re-run this inspection after any conversational gap, not just at the
  start.** The branch is not a stable fact across a long session.

### 1a — Environment preflight (read-only)

Before recommending anything, check that the checkout can actually run the
project's gates. This only reads and will report findings: **never install** anything and
never change a file, since a missing piece is the owner's call.

- **Node.** Compare `node --version` with the major in `.node-version` (the
  project's authority for it). A mismatch is a finding, not an error.
- **Dependencies.** `node_modules` should exist. If it is missing, the
  hooks and `pnpm verify` will fail until `pnpm install` is run.
- **Git hooks.** `lefthook`'s hooks should be installed in the checkout (look
  for `pre-commit` and `pre-push` under the directory `git rev-parse --git-path hooks`
  prints, which honours `core.hooksPath` and linked worktrees). If they are
  missing, nothing runs the gates before a commit or push.

Report each finding in one line and carry on: they feed the Step 4 summary
and never block the branch decision. Skip a check whose file does not exist in
this project (no `.node-version`, no `lefthook.yml`).

### 2 — Infer the change scope

From the task in front of you, work out **which paths will be edited** and
whether any are _guarded_ (under `src/**` or `tests/**`). This drives the PR
decision. Every change is made in a worktree, because the main checkout
blocks all edits. A docs-only or `.claude/`-only change touches no guarded
path, so a PR may be optional; a change under `src/` or `tests/` always needs
a PR.

### 3 — Recommend each decision

- **Worktree and branch** — recommend a new worktree off a freshly fetched
  `origin/main` on `feat/<slug>` (`fix/<slug>` for a bug fix, `chore/<slug>`
  for maintenance), with the slug derived from the task (kebab-case, short).
  If the session is already in a worktree on a suitable branch, recommend
  **staying** in it. Never recommend editing in the main checkout, or `main`
  or a detached-on-`main` HEAD.
- **PR required?** — **yes** whenever a guarded path is in scope: land via
  PR, never a direct commit to `main`. For docs/config-only changes, note
  that a PR is optional but still recommended.
- **Push target** — `origin <the recommended branch>`. Never `origin main`.

### 4 — Confirm with the user (blocking)

Ask every decision that applies in **one** `AskUserQuestion` call — branch,
PR-required, and push target — one question per decision, with your inferred
recommendation listed **first** and labelled "(Recommended)". For the
branch, offer the inferred `feat/<slug>` plus an "Other" path for a custom
slug. Make it explicit in your framing that **nothing is written and no
branch is created until they confirm** — this is the whole point of the
gate.

If the user has _already_ told you the branch to use (e.g. "do it on
`fix/foo`"), don't re-ask that dimension — treat it as confirmed and only
surface the decisions still open.

### 5 — Act on the confirmed decisions

If `.claude/skills/working-in-worktrees/` exists (an optional add-on, not
part of this baseline), use its start mode for this step instead of a bare
branch switch — it gets the same branch, plus an isolated worktree and its
own installed dependencies in one move. Otherwise:

Fetch first, then start in a worktree off the fresh `origin/main`, never a
branch switch in the main checkout, where the `guard-shared-checkout` hook
blocks the edit and the commit. `EnterWorktree` does both (the `worktree`
setting in `.claude/settings.json` sets `baseRef` to `fresh`). By hand:

```bash
git fetch origin
git worktree add .claude/worktrees/<slug> -b feat/<slug> origin/main   # or fix/<slug>, chore/<slug>
```

Verify you are in the new worktree, on a branch that is neither `main` nor
detached-on-`main`, before handing back; if not, loop back to Step 4 rather than proceeding into a write that the
guard will reject. When **resuming an existing feature branch** that may
have fallen behind, resync it with `origin/main` before working (or defer to
the resync step in `creating-prs`) so the branch does not drift from the
base over multiple sessions.

### 6 — Hand back

Report a one-line summary of the confirmed decisions — branch, PR
(yes/no), push target — so the calling skill or the user proceeds with the
context recorded.
