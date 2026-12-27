/*
 * Reads every messages/<locale>.json and messages/identical.json, checks them
 * and reports each problem on stderr. Returns the process exit code.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { checkMessageFiles } from "./messages.mjs";

const IDENTICAL_FILE = "identical.json";
const LOCALE_FILE = /^([a-z]{2})\.json$/;

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function runMessagesCheck({ directory, report = console.error }) {
  const files = {};
  let identical = {};

  for (const name of readdirSync(directory)) {
    const match = LOCALE_FILE.exec(name);
    if (match) files[match[1]] = readJson(path.join(directory, name));
    if (name === IDENTICAL_FILE)
      identical = readJson(path.join(directory, name));
  }

  const problems = checkMessageFiles({ files, identical });
  if (problems.length === 0) return 0;

  report(
    `The message files have ${problems.length} problem(s):\n${problems.join("\n")}`,
  );
  return 1;
}
