# Security Policy

## Scope

This covers `m3l-themes`: the generator that turns the m3l-design tokens into theme files, and the themes it builds. The themes are colour data and run no code, so the main risk is the release pipeline: a tampered build or a stolen publishing token could ship altered themes to editors and sites.

## Supported versions

| Version | Supported |
| --- | --- |
| The latest commit on `main` | Yes |
| Anything else | No |

Maintained by the monte3l maintainers on a best-effort basis. Fixes follow the response process below, with no further commitment.

## Reporting a vulnerability

Use GitHub's [private vulnerability reporting](https://github.com/monte3l/m3l-themes/security/advisories/new) for this repository.

> [!IMPORTANT]
> Do not open a public issue for a suspected vulnerability.

Include the affected version, the steps to reproduce and the impact you think it has. You should get an acknowledgment within 7 days, and you will hear back before a fix ships.

## Response process

1. **Acknowledge** the report within 7 days.
2. **Triage.** Reproduce it, and decide its severity and scope.
3. **Fix privately** in a security advisory's temporary private fork. A confirmed vulnerability of medium or higher severity is fixed within 60 days of confirmation, and a critical one as fast as a review allows.
4. **Request a CVE** through the advisory when the issue warrants one.
5. **Publish** the advisory once the fix is released, crediting the reporter unless they ask not to be.

## What you can and cannot expect

**What this project guarantees.** Dependency Review, CodeQL and Gitleaks run on every pull request, so a new dependency with a high or critical known vulnerability, a new code-scanning alert of that severity and a committed secret each fail the check.

**What it does not guarantee.** That every theme file comes from the build, and that text colours meet 4.5:1 contrast. Both are planned (see [`ROADMAP.md`](ROADMAP.md)), and each moves up to a guarantee once CI checks it. Nothing is published yet.

## Dependency and code-scanning findings

Dependency Review fails a pull request that adds a dependency with a high or critical known vulnerability or a license outside the allow-list. CodeQL fails it on a new alert of error severity or critical or high security severity. Gitleaks scans for secrets.

### Adding a dependency

A dependency is selected in an issue before the pull request: by whether the project can do without it, whether it is maintained, and whether its license is on the allow-list in `.github/workflows/dependency-review.yml`. It is obtained from the npm registry through the committed lockfile, which pins an exact version and an integrity hash, and CI installs it with a frozen lockfile. A package that needs an install script is allowed one only by name in `pnpm-workspace.yaml`. It is tracked by Dependabot, which proposes updates weekly after a cooldown, and by Dependency Review, which fails a pull request that adds a vulnerable or disallowed one. A tool used only in CI, like the extension publish tools, gets its own directory under `tools/` with its own lockfile. How each dependency fits the threat model is in [`docs/assurance-case.md`](docs/assurance-case.md).

## Secrets

These are the credentials the repository's automation uses. A credential lives only in GitHub's secret store, never in a file, a log, an issue or a message, and a workflow gets one only by name on the step that needs it. Only the two organization owners can create, replace or delete one.

| Secret | Scope | Reaches | Expiry |
| --- | --- | --- | --- |
| `RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY` | The `release` environment, limited to `main`, read by the jobs of the two shared release workflows that `release.yml` calls, which run in that environment | Client ID and private key of the `monte3l-release` GitHub App, installed in every organization repository. It opens the release pull request, tags the released commit, creates the draft release and publishes it. Each job mints its own token, which lasts an hour and is limited to this repository. The prepare token has `contents: write`, `pull-requests: write` and `workflows: write`. The publish token has `contents: write` and `workflows: write`, and is made just before the publish step. `workflows: write` is there because GitHub refuses to create or publish a release without it when a workflow file changed on `main` after the released commit, and `GITHUB_TOKEN` cannot have it | The private key has no expiry date in GitHub and is rotated by hand every year (last 2026-12-01, next 2027-12-01). The client id is an identifier |
| `JANITOR_APP_CLIENT_ID`, `JANITOR_APP_PRIVATE_KEY` | The `env-janitor` environment, limited to `main`, read by `environments.yml` | A GitHub App that deletes stale deployment environments | The private key is rotated by hand every year (last 2026-12-01, next 2027-12-01). The client id is an identifier |
| `GITLEAKS_LICENSE` | Organization secret shared with this repository | A free license for the Gitleaks action. It reads nothing in the repository | Annual renewal |

Environment secrets reach only the jobs running on `main`, so `bin/env-secrets.sh set NAME` in `monte3l/.github` writes each App key to the environment of every repository that has one, and no organization secret of those names is shared here. If a secret is exposed, revoke or rotate it first, read what it reaches above, check the workflow runs for use, and write a short private record.

## Verifying releases

Each release is built by `release.yml` from its tagged commit, and its npm tarball and `.vsix` file carry build provenance. Check a downloaded file with the GitHub CLI:

```bash
gh attestation verify <file> --repo monte3l/m3l-themes
```

A passing check shows the file was produced by a workflow of this repository. The commit in the provenance is the one the workflow run started from. It can be earlier or later than the tagged commit, because a run can wait for an approval or pick up an older release. The file is built from the tagged commit either way, so compare or rebuild from the tag.

## Accepted OpenSSF Scorecard findings

Background, not policy: this explains the Scorecard results for anyone who looks them up. `scorecard.yml` runs weekly and surfaces its findings as Code Scanning alerts. A new repository gets several on its first run (Maintained, Fuzzing and others it cannot satisfy yet). One that is dismissed instead of fixed is listed here with the reason, and the dismissal cites this section. Do not turn a dismissed finding into a standing bypass.

| Check | Score | Why it stays |
| --- | --- | --- |
| Branch-Protection | 8 | The top tier asks for two approvals. The organization has two members, so a PR has one reviewer who is not its author, and requiring two would block every merge unless a standing bypass existed. The `main` ruleset has an empty bypass list on purpose. Every other protection is on: a code-owner approval, approval of the last push, stale-review dismissal, an up-to-date branch, required checks, signed commits, and no force-push or deletion. |
| CII-Best-Practices | 7 | Scorecard gives 7 for the Silver badge this project holds and 10 only for Gold. Gold asks for at least two significant contributors who are not associated with each other. The organization has two members, so that criterion cannot be met and the score stays at 7. |
| Maintained | 0 | Scorecard scores any repository under 90 days old as 0. This one was created on 2026-11-30, so it resolves itself at the end of February 2027. |
