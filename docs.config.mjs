// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// Docs kit config. The kit is design/source/docs-kit/ (vendored from m3l-design);
// its README documents every key. Every tracked *.md file must be a page or be
// excluded with a reason, or `node design/source/docs-kit/build.mjs --check` fails.

import { existsSync } from "node:fs";
import { URL } from "node:url";

// release-please writes CHANGELOG.md with the first release. The check also fails
// on an exclude that matches no file, so the exclude applies only once it exists.
const changelogExclude = existsSync(new URL("./CHANGELOG.md", import.meta.url))
  ? [{ glob: "CHANGELOG.md", reason: "release notes, also on the GitHub releases page, not a page of the site" }]
  : [];

export default {
  title: "m3l-themes",
  repo: "https://github.com/monte3l/m3l-themes",
  siteUrl: "https://themes.monte3l.com",
  designDir: "design",
  // manifest: "package.json", // or ".claude-plugin/plugin.json": its homepage must equal siteUrl
  // Code blocks in this repository's own light and dark themes, through shiki
  // (tracker: M3L-214). Reads dist/themes/vscode/, so `pnpm build` runs first.
  highlight: "bin/docs-highlight.mjs",
  // Docs-versus-code checks, see design/source/docs-kit/lib/parity.mjs (tracker: M3L-228).
  parity: ["bin/doc-parity.mjs"],
  navGroups: ["Start", "Project", "Security"],
  pages: [
    { src: "README.md", out: "index.html", group: "Start", label: "Overview" },
    { src: "GOVERNANCE.md", out: "GOVERNANCE.html", group: "Project", label: "Governance" },
    { src: "SECURITY.md", out: "SECURITY.html", group: "Security", label: "Security policy" },
    { src: "docs/assurance-case.md", out: "assurance-case.html", group: "Security", label: "Assurance case" },
  ],
  exclude: [
    ...changelogExclude,
    { glob: "design/README.md", reason: "the marker of the m3l-design copy, not reader-facing" },
    { glob: ".claude/**", reason: "instructions for coding agents, not reader-facing" },
    { glob: "ROADMAP.md", reason: "the maintainers' plan, tracked in the repository, not a page of the site" },
    { glob: "docs/decisions/**", reason: "decision records for maintainers, not reader-facing" },
    { glob: "docs/design.md", reason: "the project brief for maintainers and the groundwork bootstrap, not a page yet" },
    { glob: "docs/research/**", reason: "refresh trackers for the guidance skills, for maintainers and coding agents, not reader-facing" },
    { glob: ".groundwork/**", reason: "what m3l-groundwork recorded when it adopted this repository, for maintainers, not reader-facing" },
    { glob: "vscode/README.md", reason: "the README shipped inside the VS Code extension, shown on the Marketplace, not a page of the site" },
    { glob: "knowledge/**", reason: "the maintainers' knowledge base: pages go in \"pages\" once the wiki is wired into the docs kit" },
  ],
  // For agents (off by default): a .md copy of every page, llms.txt (llmstxt.org) and a sitemap.
  // A page may carry a one-line `summary`, which llms.txt prints after its link.
  // llms: { description: "One line on what the project is.", optionalGroups: ["Security"], full: true },
  // sitemap: true,
  // generators: ["scripts/site/example.mjs"], // pages that cannot come from Markdown
};
