# design/ -- m3l-design, vendored

This repository follows **m3l-design**, the shared design system for
everything published under the `monte3l` GitHub org.

- **Source:** [github.com/monte3l/m3l-design](https://github.com/monte3l/m3l-design)
- **Version copied:** `v1.8.1`
- **Last re-synced:** 2026-12-23
- **Tier:** vendored

## What "vendored tier" means here

The themes are generated from the system's tokens, so this repository carries
a copy of it: `source/`, `tokens.css` and `SHA256SUMS`, replaced wholesale by
`bin/sync-design.sh <tag> <path-to-m3l-themes>`, run from an m3l-design
checkout. The script lives in m3l-design, not in this repository. The
repository publishes no docs site, so the docs kit in `source/docs-kit/` is
part of the copy but nothing here runs it. `node bin/check-docs.mjs`, a step of
`pnpm verify`, checks the copy against `SHA256SUMS`. Never edit the copy by
hand: local divergence belongs in `design/local/`, which a re-sync never
touches.
