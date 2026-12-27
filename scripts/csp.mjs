#!/usr/bin/env node
/*
 * Runs after next build: hashes the inline scripts of every page in out/ and
 * writes its Content-Security-Policy meta tag. Reads NEXT_PUBLIC_SUPABASE_URL
 * from the environment files the same way next build does.
 */
import nextEnv from "@next/env";

import { runCsp } from "./lib/run-csp.mjs";

nextEnv.loadEnvConfig(process.cwd());

process.exitCode = runCsp({
  directory: "out",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
});
