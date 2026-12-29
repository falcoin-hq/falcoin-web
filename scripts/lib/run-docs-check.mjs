/*
 * Reads every file of docs/en/ and docs/fr/ and the list of texts allowed to
 * stay the same in docs/identical.json, compares them with
 * scripts/lib/docs-parity.mjs and reports each problem on stderr. Returns the
 * process exit code.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { checkDocsParity } from "./docs-parity.mjs";

function readTree(directory) {
  const files = {};
  for (const name of readdirSync(directory, { recursive: true })) {
    const file = path.join(directory, name);
    if (!name.includes(".")) continue;
    files[name.split(path.sep).join("/")] = readFileSync(file, "utf8");
  }
  return files;
}

function readIdentical(directory) {
  const file = path.join(directory, "identical.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

export function runDocsCheck({ directory, report = console.error }) {
  const problems = checkDocsParity({
    english: readTree(path.join(directory, "en")),
    french: readTree(path.join(directory, "fr")),
    identical: readIdentical(directory),
  });
  if (problems.length === 0) return 0;

  for (const problem of problems) report(`[docs] ${problem}`);
  return 1;
}
