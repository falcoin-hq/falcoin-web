#!/usr/bin/env node
/*
 * Runs before next build and fails when an app route is named like a
 * language code (see scripts/lib/routes.mjs).
 */
import { runRoutesCheck } from "./lib/routes.mjs";

process.exitCode = runRoutesCheck({ directory: "src/app" });
