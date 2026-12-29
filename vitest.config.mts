import react from "@vitejs/plugin-react";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), fumadocsMdx()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: false,
    include: [
      "src/**/*.test.{ts,tsx}",
      "eslint-rules/**/*.test.mjs",
      "scripts/**/*.test.mjs",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/**/*.{ts,tsx}",
        "eslint-rules/comments.mjs",
        "eslint-rules/export-name.mjs",
        "scripts/lib/**/*.mjs",
      ],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        "scripts/**/*.test.mjs",
      ],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
