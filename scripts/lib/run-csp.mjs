/*
 * Gives every exported HTML page under the output directory its CSP meta tag,
 * rewrites the files, and reports each page that could not be secured on
 * stderr. Returns the process exit code: a page left without its policy fails
 * the build, so it never deploys.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { securePage, supabaseOrigin } from "./csp.mjs";

function htmlFilesIn(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}

function connectSourcesOf(supabaseUrl, report) {
  try {
    return [supabaseOrigin(supabaseUrl)];
  } catch (error) {
    report(error.message);
    return null;
  }
}

export function runCsp({
  directory,
  supabaseUrl,
  report = console.error,
  log = console.log,
}) {
  const connectSources = connectSourcesOf(supabaseUrl, report);
  if (connectSources === null) return 1;

  const pages = htmlFilesIn(directory);
  const problems = [];
  for (const file of pages) {
    const page = securePage(readFileSync(file, "utf8"), { connectSources });
    if (page.html !== null) writeFileSync(file, page.html);
    const name = path.relative(directory, file);
    problems.push(...page.problems.map((problem) => `${name}: ${problem}`));
  }

  if (pages.length === 0) problems.push(`no HTML page in ${directory}`);
  if (problems.length > 0) {
    report(`The CSP step failed:\n${problems.join("\n")}`);
    return 1;
  }
  log(`[csp] ${pages.length} pages secured`);
  return 0;
}
