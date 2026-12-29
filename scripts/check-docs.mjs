/*
 * Runs the parity check of scripts/lib/docs-parity.mjs on docs/, in
 * pre-commit and before every build.
 */
import { runDocsCheck } from "./lib/run-docs-check.mjs";

process.exitCode = runDocsCheck({ directory: "docs" });
