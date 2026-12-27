#!/usr/bin/env node
/*
 * Checks the licenses of the production dependencies installed from the
 * lockfile (see scripts/lib/licenses.mjs), against the exceptions listed in
 * scripts/license-exceptions.json.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { runLicensesCheck } from "./lib/licenses.mjs";

const report = execFileSync("pnpm", ["licenses", "list", "--prod", "--json"], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});

process.exitCode = runLicensesCheck({
  report: JSON.parse(report),
  exceptions: JSON.parse(
    readFileSync("scripts/license-exceptions.json", "utf8"),
  ),
});
