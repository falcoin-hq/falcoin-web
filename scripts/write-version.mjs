#!/usr/bin/env node
/*
 * Runs after next build and copies the build id into out/version.json, an
 * unhashed file an open tab can poll to notice a new deployment.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const buildId = readFileSync(join(root, ".next/BUILD_ID"), "utf8").trim();

const payload = {
  buildId,
  builtAt: new Date().toISOString(),
};

writeFileSync(
  join(root, "out/version.json"),
  `${JSON.stringify(payload, null, 2)}\n`,
);

console.log(`[write-version] out/version.json -> ${buildId}`);
