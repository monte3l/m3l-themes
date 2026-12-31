# Security Policy

## Scope

This covers `m3l-themes`: the generator that turns the m3l-design tokens into theme files, and the themes it builds. The themes are colour data and run no code, so the main risk is the release pipeline: a tampered build or a stolen publishing token could ship altered themes to editors and sites.

## Supported versions

| Version | Supported |
| --- | --- |
| The latest release (1.1.x) | Yes |
| The latest commit on `main` | Yes, where fixes land first |
| Earlier releases | No |

A fix ships in a new release, on [GitHub releases](https://github.com/monte3l/m3l-themes/releases), npm (`@monte3l/themes`), the VS Code Marketplace and Open VSX at once. To get it, update to the latest version. An older version is not patched.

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

**What this project guarantees.** Dependency Review, CodeQL and `Secret scan` run on every pull request, so a new dependency with a high or critical known vulnerability, a new code-scanning alert of that severity and a committed secret each fail the check. Every released file is built by `release.yml` from the tagged commit and carries build provenance, and a test fails while a committed theme copy differs from what the generator writes.

**What it does not guarantee.** That every text colour meets 4.5:1 contrast. `pnpm check:contrast` checks the pairs the README lists on every pull request, and the rest of the gate is planned (see [`ROADMAP.md`](ROADMAP.md)). It moves up to a guarantee once CI checks all of it.

## Dependency and code-scanning findings

Dependency Review fails a pull request that adds a dependency with a high or critical known vulnerability or a license outside the allow-list. CodeQL fails it on a new alert of error severity or critical or high security severity. The `main` ruleset then blocks the merge. GitHub [does not apply that rule](https://docs.github.com/en/code-security/concepts/code-scanning/merge-protection#exceptions-and-limitations) to a Dependabot pull request that CodeQL default setup analyzes, or to a merge queue group. `Secret scan` (`secret-scan.yml`), run by Betterleaks, scans for secrets in the commits of every pull request and push to `main`, and weekly in the full history, with merge commits and commit messages. Its check is required on `main`, so a finding blocks the merge.

### Adding a dependency

A dependency is selected in an issue before the pull request: by whether the project can do without it, whether it is maintained, and whether its license is on the allow-list in `.github/workflows/dependency-review.yml`. It is obtained from the npm registry through the committed lockfile, which pins an exact version and an integrity hash, and CI installs it with a frozen lockfile. A package that needs an install script is allowed one only by name in `pnpm-workspace.yaml`. It is tracked by Dependabot, which proposes updates weekly after a cooldown, and by Dependency Review, which fails a pull request that adds a vulnerable or disallowed one. An npm tool used only in CI, like the extension publish tools, gets its own directory under `tools/` with its own lockfile. The Betterleaks scanner is not an npm package: `secret-scan.yml` downloads its release archive and checks it against a SHA-256 written in the workflow before it unpacks it. The job holds read-only permissions and no secrets. Dependabot does not read that pin, so it is moved by hand, version and digest together. How each dependency fits the threat model is in [`docs/assurance-case.md`](docs/assurance-case.md).

## Secrets

These are the stored credentials the repository's automation uses, and one it no longer uses, `GITLEAKS_LICENSE`, which is listed until it is deleted. A credential lives only in GitHub's secret store, never in a file, a log, an issue or a message. A workflow gets one only by name, and never through `secrets: inherit`: through `env:` or `with:` on the one step that needs it, or through `secrets:` on the job that calls a shared workflow. Only the two organization owners can create, replace or delete one.

| Secret | Scope | Reaches | Expiry |
| --- | --- | --- | --- |
| `RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY` | The `release` environment, limited to `main`, read by the jobs of the two shared release workflows that `release.yml` calls, which run in that environment | Client ID and private key of the `monte3l-release` GitHub App, installed in every organization repository. It opens the release pull request, tags the released commit, creates the draft release and publishes it. Each job mints its own token, which lasts an hour and is limited to this repository. The prepare token has `contents: write`, `pull-requests: write` and `workflows: write`. The publish token has `contents: write` and `workflows: write`, and is made just before the publish step. `workflows: write` is there because GitHub refuses to create or publish a release without it when a workflow file changed on `main` after the released commit, and `GITHUB_TOKEN` cannot have it | The private key has no expiry date in GitHub and is rotated by hand every year (last 2026-12-01, next 2027-12-01). The client id is an identifier |
| `JANITOR_APP_CLIENT_ID`, `JANITOR_APP_PRIVATE_KEY` | The `env-janitor` environment, limited to `main`, read by `environments.yml` | A GitHub App that deletes stale deployment environments | The private key is rotated by hand every year (last 2026-12-01, next 2027-12-01). The client id is an identifier |
| `DEPENDABOT_APP_CLIENT_ID`, `DEPENDABOT_APP_PRIVATE_KEY` | Organization Dependabot secrets, which only a run that Dependabot starts can read. `dependabot-automerge.yml` passes them to the shared `dependabot-merge.yml` in `monte3l/.github` | A GitHub App that approves a patch or minor Dependabot update and turns on auto-merge. The token it mints is limited to this repository with `contents: write`, `pull-requests: write` and `workflows: write`, and lasts an hour | The private key has no expiry date in GitHub and is rotated by hand. The client id is an identifier |
| `SLACK_ALERTS_WEBHOOK_URL` | The `slack-alerts` environment, limited to `main`, read by `failure-notice.yml` | An incoming webhook that posts one line to a Slack channel when a workflow run on `main` fails or times out. It reads nothing | No expiry date |
| `GITLEAKS_LICENSE` | Organization secret still shared with this repository. No workflow here reads it since Betterleaks became the only scanner (tracker: M3L-285) | The license key of a scanner this repository no longer runs. It reads nothing in the repository | Deleted, not renewed. It exists until the organization deletes it |

Environment secrets reach only the jobs running on `main`, so `bin/env-secrets.sh set NAME` in `monte3l/.github` writes the release and janitor App keys to the environment of every repository that has one, and no organization secret of those names is shared here. An owner stores the Dependabot App's key in the organization's Dependabot secrets, which that script does not write. If a secret is exposed, revoke or rotate it first, read what it reaches above, check the workflow runs for use, and write a short private record.

## Verifying releases

Each release is built by `release.yml` from its tagged commit. The workflow signs every file it ships with a [Sigstore](https://www.sigstore.dev/) build provenance attestation, keyless: there is no long-lived signing key to obtain, and the signature is bound to the workflow's identity, `https://github.com/monte3l/m3l-themes/.github/workflows/release.yml@refs/heads/main`. Each GitHub release holds these files:

| File | What it is |
| --- | --- |
| `monte3l-themes-<version>.tgz` | The npm package, the same file npm serves |
| `m3l-themes-<version>.vsix` | The VS Code extension, the same file the Marketplace and Open VSX serve |
| `<file>.sigstore.json` | The Sigstore bundle of the file's provenance attestation |
| `monte3l-themes-<version>.tgz.cdx.json` | The CycloneDX SBOM of the npm package, attested against the tarball |

Check a downloaded file with the GitHub CLI. The check fails unless the attestation was signed by this repository's `release.yml` and names the file's SHA-256 digest:

```bash
gh attestation verify <file> --repo monte3l/m3l-themes \
  --signer-workflow monte3l/m3l-themes/.github/workflows/release.yml
```

To check against the bundle from the release instead of fetching the attestation from GitHub, add `--bundle <file>.sigstore.json`. For the npm package, `npm audit signatures` in a project that installed it checks the registry signature and the provenance attestation npm records. The `.vsix` that reaches the Marketplace and Open VSX is the release asset itself: the publish job downloads it and runs the same `gh attestation verify` before it publishes.

A passing check shows the file was produced by a workflow of this repository. The commit in the provenance is the one the workflow run started from. It can be earlier or later than the tagged commit, because a run can wait for an approval or pick up an older release. The file is built from the tagged commit either way, so compare or rebuild from the tag.

## Accepted OpenSSF Scorecard findings

Background, not policy: this explains the Scorecard results for anyone who looks them up. `scorecard.yml` runs weekly and surfaces its findings as Code Scanning alerts. A new repository gets several on its first run (Maintained, Fuzzing and others it cannot satisfy yet). One that is dismissed instead of fixed is listed here with the reason, and the dismissal cites this section. Do not turn a dismissed finding into a standing bypass.

| Check | Score | Why it stays |
| --- | --- | --- |
| Branch-Protection | 8 | The next tier asks for two approvals and a code-owner review. The organization has two members, so a PR has one reviewer who is not its author, and requiring two would block every merge unless a standing bypass existed. The `main` ruleset has an empty bypass list on purpose. Code-owner review is off because the Dependabot auto-merge App cannot be a code owner, and its approval must count for a patch or minor update. The ruleset does require one approval, approval of the last push, stale-review dismissal, resolved review threads, the required checks, no new CodeQL alert of error severity or of high or critical security severity (GitHub does not apply this one to a Dependabot pull request), and signed commits, and it blocks force-pushes and deletion. A branch need not be up to date itself: a merge queue tests each PR on top of `main`, which Scorecard counts as the same protection. |
| CII-Best-Practices | 7 | Scorecard gives 7 for the Silver badge this project holds and 10 only for Gold. Gold asks for at least two significant contributors who are not associated with each other. The organization has two members, so that criterion cannot be met and the score stays at 7. |
| Maintained | 0 | Scorecard scores any repository under 90 days old as 0. This one was created on 2026-11-30, so it resolves itself at the end of February 2027. |
