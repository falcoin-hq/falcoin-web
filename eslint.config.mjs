import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import i18next from "eslint-plugin-i18next";

import falcoinComments from "./eslint-rules/comments.mjs";
import { conventions } from "./eslint-rules/conventions.mjs";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".wrangler/**",
    "next-env.d.ts",
    "src/lib/database.types.ts",
    "semgrep/**",
  ]),
  {
    files: ["**/*.{ts,tsx,mts,mjs,js}"],
    plugins: { "falcoin-comments": falcoinComments },
    rules: { "falcoin-comments/only-header-comments": "error" },
  },
  {
    files: ["eslint-rules/**/*.mjs"],
    rules: { "import/no-anonymous-default-export": "off" },
  },
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/**/*.test.tsx", "src/test/**"],
    plugins: { i18next },
    rules: {
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: ["^(aria-label|title|alt|placeholder|label)$"],
          },
          callees: {
            exclude: ["t", "t\\.rich", "t\\.has", "register", "names"],
          },
          words: { exclude: ["Falcoin", "[^\\p{L}]+"] },
        },
      ],
    },
  },
  ...conventions,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/zod.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "zod",
              message:
                "Import z from @/lib/zod: it turns off the JIT compiler, whose new Function the Content Security Policy blocks.",
            },
          ],
        },
      ],
    },
  },
  comments.recommended,
  {
    rules: { "@eslint-community/eslint-comments/no-use": "error" },
  },
]);
