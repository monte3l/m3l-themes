---
name: creating-prs
description: >-
  Verify quality gates, push the branch, open a PR with a Conventional Commit
  title and body from commit history, then report its merge path and ask
  before turning on auto-merge. Use for /creating-prs, "open a PR", "create a pull request", "ship
  this for review", "get this merged", or after finishing a fix. Requires gh
  CLI auth.
allowed-tools: Bash(git status --porcelain) Bash(git fetch origin) Bash(git log origin/main..HEAD --oneline) Bash(gh pr view *)
---

# creating-prs

Takes a branch with committed work from "ready" to "opened, gated, and
waiting for the user's merge decision". Assumes `starting-work` already put you
on the right branch.

## Steps

### 1 — Preflight

Confirm you're not on `main` and the tree is clean (`git status --porcelain`
empty, or everything intentionally staged). If dirty, resolve before
continuing — an uncommitted file left behind silently ships in the next
commit on this branch.

### 2 — Resync with `origin/main`

```bash
git fetch origin
git rebase origin/main                    # only if the branch was never pushed
git merge --signoff --no-edit origin/main # if it was already pushed
```

A pushed branch is merged, not rebased, because a rebase would need a
force-push and this repository never force-pushes. The merge queue squashes the
branch, so the merge commit does not reach `main`. A branch that has drifted from `main` over a long session risks a conflict
surfacing at merge time instead of now, when it's cheaper to resolve.

### 3 — Run the full quality gate

```bash
pnpm verify
```

This reproduces the lanes behind the required `verify` check, on one Node
version. Fix everything it reports before pushing — a red `pnpm verify` becomes
a red CI run and a round-trip that costs more than fixing it now.

The rest of what the `main` ruleset requires runs only in CI: the same steps on
Node 24 and 22, `DCO sign-off`, `Commit lint` (the PR title and every commit
subject), `Dependency Review`, `Secret scan` and the CodeQL results. Check the
sign-offs yourself before pushing:
`git log --no-merges --format='%h %(trailers:key=Signed-off-by,valueonly)' origin/main..HEAD`.

### 4 — Pre-push review (optional but recommended)

For anything beyond a trivial change, dispatch `code-reviewer` (and
`silent-failure-hunter` if the diff has error-handling paths) over the diff
before pushing. Catching a Must-fix here is strictly cheaper than catching
it after a human reviewer has already looked.

### 5 — Push

```bash
git push -u origin <branch>
```

Never force-push, with `--force` or `--force-with-lease`. If the push is
rejected because the remote branch has commits you lack, fetch and merge them,
then push again.

### 6 — Gather commits since `main`

```bash
git log origin/main..HEAD --oneline
```

This is the raw material for the PR title and body — read every commit
message, don't just count them.

### 7 — Title

A Conventional Commit–shaped title summarizing the PR as a whole (not just
the first commit): `<type>: <subject>`, same rules as an individual commit
subject (imperative, ≤70 chars, lowercase after the colon). If the PR
contains a `feat!:` commit, the title carries `!` too.

### 8 — Body

Structure:

```
## Summary
<1-3 sentences: what this PR does and why>

## Changes
- <bullet per meaningfully distinct change, not per commit>

## Semver impact
<one sentence: what changed in the public surface, or "none">

## Test plan
<how this was verified: `pnpm verify` passing, plus anything manual>
```

### 9 — Submit

```bash
gh pr create --title "<title>" --body "$(cat <<'EOF'
<body>
EOF
)"
```

### 10 — Confirm mergeability

```bash
gh pr view --json mergeable,mergeStateStatus
```

If `mergeable: "CONFLICTING"`, resolve the conflict before proceeding to the
next step — don't offer auto-merge on a PR that can't merge.

### 11 — Report the merge path

A merge is the user's decision, and so is turning on auto-merge, because it
merges without another question. Asking for a PR is not approval to merge it.

- **The change is low-risk** (docs, a mechanical chore, a well-reviewed small
  fix) and CI is passing or still running: report the PR URL and ask whether to
  turn on auto-merge (`gh pr merge --auto --squash`). Run it only after an
  explicit yes for this PR. `finishing-work` picks up once it actually merges.
- **The change is substantive** (a new public symbol, a behavior change, a
  breaking change): leave the PR open for human review. Report the PR URL
  and stop here.
- **Either way**, the `main` ruleset also needs every review thread resolved and
  one approval from someone other than the author of the last push, so
  auto-merge waits for that too. Say so in your report.

## Notes

- Use the `gh` CLI for every GitHub operation in this skill (issue/PR reads,
  mutations, checks) rather than the raw REST API.
- If the project has a PR template (`.github/pull_request_template.md`),
  read it first and follow its structure instead of the generic shape above.
