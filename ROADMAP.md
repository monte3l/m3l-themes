---
reviewed: 2026-11-30
---

# Roadmap

What m3l-themes intends to do, and not do, over roughly the next year. It lists what
is still ahead. What has shipped is in the git history and the GitHub releases.
Work that can be closed is a GitHub issue, linked from here. Work the maintainers
track in their private tracker names its item as `tracker: KEY-12` instead. Statements
that stay true until something changes are written here.

## Now

Nothing is in progress. Release 1.1.2 is on GitHub releases, npm, the VS Code Marketplace and Open VSX, and the project holds the OpenSSF Best Practices Silver badge.

## Next 12 months

Nothing is planned yet. An item appears here once someone commits to it.

## Known limits

- **No syntax colour roles.** m3l-design 1.6.1 has no syntax role group, so the VS Code theme maps its TextMate scopes and semantic tokens onto existing accent, status and text roles (decision 0001). Strings and constants borrow the success and warning colours, and a change to those tokens changes the syntax colours too. An upstream syntax role group would replace the mapping. (tracker: M3L-6)

## Unverified

None. The Marketplace and Open VSX Trusted Publishing claim was confirmed when the release workflow published 1.1.2 to both.

## What this project will not do

- **Hand-edited theme files.** Everything is generated, and a hand edit is lost on the next build.
- **Fonts inside a theme.** A theme cannot set a font, and the toolchain baseline handles fonts.
