// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// Fails when the README and the code disagree:
// - the Node major the Requirements section names against .node-version,
// - the terminals and options of the install command against src/install/cli.ts,
// - each contrast-gate list the README names (`NAME` (`path`)) against an
//   exported constant of that name in that file,
// - each theme file the package exports against the README.
//
// The docs kit runs this as a parity module (docs.config.mjs `parity`), so
// `node design/source/docs-kit/build.mjs --check` covers it. Standalone:
// `node bin/doc-parity.mjs` prints ok or the drift and exits 1.
// tracker: M3L-228
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  assertSameSet,
  codeSpans,
  section,
  tableColumn,
} from "../design/source/docs-kit/lib/parity.mjs";

const read = (root, path) => readFileSync(join(root, path), "utf8");

/** Terminal names in the `type Terminal = "a" | "b"` union of cli.ts. */
const terminalsInCode = (cli) => {
  const union = /type Terminal\s*=\s*([^;]+);/.exec(cli);
  return union
    ? [...union[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1])
    : [];
};

/** Every `--flag` on the first usage line of cli.ts. */
const optionsInCode = (cli) => {
  const usage = /"usage: m3l-themes install[^"]*"/.exec(cli);
  return usage ? [...new Set(usage[0].match(/--[a-z-]+/g) ?? [])] : [];
};

/** Returns one message per drift; empty when the documentation matches the code. */
export default function check({ root }) {
  const problems = [];
  const readme = read(root, "README.md");
  const cli = read(root, "src/install/cli.ts");

  const nodeMajor = read(root, ".node-version").trim().split(".")[0];
  const requirements = section(readme, "Requirements");
  if (requirements === null)
    problems.push("README has no Requirements section");
  else if (!new RegExp(`\\(${nodeMajor}\\b`).test(requirements)) {
    problems.push(
      `README Requirements does not name the .node-version major (${nodeMajor})`,
    );
  }

  const install = section(readme, "Install a terminal theme with one command");
  if (install === null) problems.push("README has no install command section");
  else {
    const documented = [
      ...install.matchAll(/npx @monte3l\/themes install ([a-z0-9-]+)/g),
    ].map((m) => m[1]);
    problems.push(
      ...assertSameSet(
        "README install command terminals",
        documented,
        terminalsInCode(cli),
      ),
    );
    problems.push(
      ...assertSameSet(
        "README install command options",
        tableColumn(install, "Option").flatMap(codeSpans),
        optionsInCode(cli),
      ),
    );
  }

  const gate = section(readme, "The contrast gate");
  if (gate === null) problems.push("README has no contrast gate section");
  else {
    for (const [, name, path] of gate.matchAll(
      /`([A-Z][A-Z0-9_]+)` \(`([^`]+)`\)/g,
    )) {
      if (!existsSync(join(root, path))) {
        problems.push(
          `README contrast gate: ${path} (named for ${name}) does not exist`,
        );
      } else if (
        !new RegExp(`export const ${name}\\b`).test(read(root, path))
      ) {
        problems.push(`README contrast gate: ${path} exports no ${name}`);
      }
    }
  }

  const manifest = JSON.parse(read(root, "package.json"));
  for (const key of Object.keys(manifest.exports ?? {})) {
    if (key === "./package.json") continue;
    const specifier = `${manifest.name}${key.slice(1)}`;
    if (!readme.includes(specifier))
      problems.push(`README does not name the export ${specifier}`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const problems = check({ root });
  if (problems.length === 0) console.log("doc-parity: ok");
  else {
    for (const problem of problems) console.error(`doc-parity: ${problem}`);
    process.exit(1);
  }
}
