/*
 * Runs the message checks of scripts/lib/messages.mjs on messages/*.json, in
 * pre-commit and in CI.
 */
import { runMessagesCheck } from "./lib/run-messages-check.mjs";

process.exitCode = runMessagesCheck({ directory: "messages" });
