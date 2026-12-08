# Publish the VS Code theme to both registries from one release

- **Status:** proposed
- **Date:** 2026-12-08

## Context

The brief says the VS Code theme goes to the VS Code Marketplace and to Open VSX
through Trusted Publishing (tracker: M3L-53). Two facts now make that possible
without a stored token on either side:

| Registry            | CLI and version               | Trusted Publishing command          | Source                                                             |
| ------------------- | ----------------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| VS Code Marketplace | `@vscode/vsce` 4.0.0 or later | `vsce publish --oidc`               | `vsce` source, read through `npm pack` (tracker: M3L-43)           |
| Open VSX            | `ovsx` 1.2.0 or later         | `ovsx publish --trusted-publishing` | `ovsx` 1.4.0 README, "Trusted Publishing", read through `npm pack` |

Both read the GitHub Actions OIDC token, so the publishing job needs
`id-token: write` and nothing else. On each registry, an owner registers this
repository and workflow as a trusted publisher once.

Neither registry lets Trusted Publishing create the publisher. The Marketplace
publisher and the Open VSX namespace are created once by hand, and `ovsx`
documents that creating a namespace needs a personal access token. That token is
used once, from a maintainer's machine, and is never stored in this repository.

The open-vsx.org registry and the Marketplace site could not be opened from the
machine that wrote this record, so the registry side of both claims is still
unverified. The client side is in the published packages.

## Options

- **Both registries from one release.** One job builds one `.vsix`, attests it,
  and runs both publish commands. VSCodium, Cursor and other Open VSX editors get
  the same build on the same day. It waits until both publishers exist.
- **Marketplace first, Open VSX later.** Reaches VS Code users sooner if the Open
  VSX namespace is slow to set up. Users of other editors wait, and the two
  registries can drift apart by a version.
- **Open VSX first.** It has no advantage here, because VS Code is the first target
  in the brief.

## Decision

Proposed: both registries from one release. The theme is colour data, so the
only real risk is a tampered or mismatched build, and one `.vsix` published to
both closes that gap. Setting up the second publisher is a one-time step
once the first exists, so waiting for it costs little. If one registry
blocks for more than a release cycle, the other may go first, and this record is
superseded.

## Consequences

- The release workflow gains a publish job after the build. It pins `vsce` at
  4.0.0 or later and `ovsx` at 1.2.0 or later, and runs both with no secret.
- Before the first publish, a maintainer creates the `monte3l` publisher on the
  Marketplace and the `monte3l` namespace on Open VSX (tracker: M3L-44), and
  registers the trusted publisher on each.
- Nothing can be published until a theme exists (tracker: M3L-8).
- **Done when** the same version of the VS Code theme installs from both the
  Marketplace and Open VSX, and it was published by the release workflow with no
  stored token.
- Revisit if either registry drops Trusted Publishing, or if the extension needs
  a platform-specific build.
