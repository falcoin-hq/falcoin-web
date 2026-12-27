/*
 * The frontend conventions shared by falcoin-web and falcoin-admin, identical
 * in both: one component per file, feature folders with one-way dependencies,
 * naming, size limits, strict TypeScript and sorted imports. Each exception is
 * listed here with its reason, never in a comment of the code it exempts.
 */
import { readdirSync } from "node:fs";

import nextVitals from "eslint-config-next/core-web-vitals";
import checkFile from "eslint-plugin-check-file";
import simpleImportSort from "eslint-plugin-simple-import-sort";

import falcoinConventions from "./export-name.mjs";

const SOURCE_FILES = ["src/**/*.{ts,tsx}"];
const TEST_FILES = ["src/**/*.test.{ts,tsx}", "src/test/**"];
const UI_PRIMITIVES = ["src/components/ui/**"];
const FRAMEWORK_ENTRY_FILES = [
  "src/app/**/{page,layout,not-found,error,global-error,loading,template,default}.tsx",
  "src/app/**/{robots,sitemap,manifest}.ts",
  "src/i18n/request.ts",
  "src/*/worker.ts",
];
const SHARED_FOLDERS = [
  "./src/components",
  "./src/hooks",
  "./src/lib",
  "./src/i18n",
];

const jsxA11y = nextVitals.find((config) => config.plugins?.["jsx-a11y"])
  .plugins["jsx-a11y"];

function featureNames() {
  try {
    return readdirSync("src/features", { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

const dependencyZones = [
  ...SHARED_FOLDERS.map((target) => ({
    target,
    from: ["./src/features", "./src/app", "./src/workers"],
    message: "Shared code never imports a feature, a route or a worker.",
  })),
  {
    target: "./src/features",
    from: ["./src/app", "./src/workers"],
    message: "A feature never imports a route or a worker.",
  },
  ...featureNames().map((feature) => ({
    target: `./src/features/${feature}`,
    from: "./src/features",
    except: [`./${feature}`],
    message:
      "A feature never imports another feature: move what both need to src/lib/.",
  })),
];

const RESTRICTED_SYNTAX = [
  {
    selector: "TSEnumDeclaration",
    message: "Use a union type or an `as const` object, never an enum.",
  },
  {
    selector:
      "TSTypeReference[typeName.name=/^(FC|FunctionComponent)$/], TSTypeReference[typeName.right.name=/^(FC|FunctionComponent)$/]",
    message:
      "Type the props in the signature instead of React.FC: `function Card({ title }: CardProps)`.",
  },
];

const NO_UNKNOWN_PROPS_SPREAD = {
  selector:
    "JSXSpreadAttribute[argument.type='Identifier'][argument.name=/^(props|rest|others?)$/]",
  message:
    "No spread of unknown props outside src/components/ui/: pass each prop by name.",
};

const namingConvention = [
  "error",
  { selector: "default", format: ["camelCase"], leadingUnderscore: "forbid" },
  { selector: "import", format: null },
  {
    selector: "variable",
    format: ["camelCase", "PascalCase", "UPPER_CASE"],
  },
  {
    selector: "variable",
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: ["is", "has", "can", "should"],
    filter: { regex: "^[A-Z0-9_]+$", match: false },
  },
  {
    selector: "variable",
    modifiers: ["destructured"],
    format: null,
  },
  { selector: "function", format: ["camelCase", "PascalCase"] },
  {
    selector: "parameter",
    format: ["camelCase", "PascalCase"],
    leadingUnderscore: "allow",
  },
  { selector: "parameter", modifiers: ["destructured"], format: null },
  { selector: "typeLike", format: ["PascalCase"] },
  {
    selector: "interface",
    format: ["PascalCase"],
    custom: { regex: "^I[A-Z]", match: false },
  },
  {
    selector: [
      "objectLiteralProperty",
      "typeProperty",
      "objectLiteralMethod",
      "typeMethod",
    ],
    format: null,
  },
  { selector: "enumMember", format: ["PascalCase"] },
];

export const conventions = [
  {
    files: SOURCE_FILES,
    plugins: {
      "check-file": checkFile,
      "simple-import-sort": simpleImportSort,
      "falcoin-conventions": falcoinConventions,
    },
    languageOptions: {
      parserOptions: { projectService: true },
    },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      "react/no-multi-comp": ["error", { ignoreStateless: false }],
      "falcoin-conventions/export-matches-file-name": "error",
      "import/no-default-export": "error",
      "import/no-restricted-paths": ["error", { zones: dependencyZones }],
      "import/no-cycle": "error",
      "import/no-duplicates": "error",
      "check-file/filename-naming-convention": [
        "error",
        { "src/**/*.{ts,tsx}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": [
        "error",
        {
          "src/app/**/": "NEXT_JS_APP_ROUTER_CASE",
          "src/!(app)/**/": "KEBAB_CASE",
        },
      ],
      "check-file/filename-blocklist": [
        "error",
        { "src/**/index.{ts,tsx}": "*.{ts,tsx}" },
        { errorMessage: "No barrel file: import the file itself." },
      ],
      "@typescript-eslint/naming-convention": namingConvention,
      "no-restricted-syntax": [
        "error",
        ...RESTRICTED_SYNTAX,
        NO_UNKNOWN_PROPS_SPREAD,
      ],
      "react/jsx-handler-names": [
        "error",
        {
          eventHandlerPrefix: "(?:handle|on)",
          eventHandlerPropPrefix: "on",
          checkLocalVariables: false,
          checkInlineFunction: false,
        },
      ],
      "react/destructuring-assignment": ["error", "always"],
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "max-lines": [
        "error",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "error",
        { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 3],
      "no-nested-ternary": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "separate-type-imports" },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../*"],
              message:
                "Import from another folder through the @/ alias; relative imports stay within a folder.",
            },
          ],
        },
      ],
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
    },
  },
  {
    files: ["src/app/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../*"],
              message:
                "Import from another folder through the @/ alias; relative imports stay within a folder.",
            },
            {
              group: [
                "@/lib/*",
                "@/hooks/*",
                "@/features/*/lib/*",
                "@/features/*/hooks/*",
                "@supabase/*",
              ],
              message:
                "A route renders one feature component: logic and data access live in the feature.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/components/**/*.tsx", "src/app/**/*.tsx"],
    ignores: TEST_FILES,
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "indexedDB",
          message: "Components render: IndexedDB goes through a hook.",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "crypto",
          property: "subtle",
          message: "Components render: the crypto layer goes through a hook.",
        },
      ],
    },
  },
  {
    files: ["src/**/components/**/*.tsx"],
    ignores: TEST_FILES,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../*"],
              message:
                "Import from another folder through the @/ alias; relative imports stay within a folder.",
            },
            {
              group: ["@supabase/*", "@/lib/supabase"],
              message:
                "Components render, hooks fetch: Supabase is called from a feature's lib/, through a hook.",
            },
          ],
        },
      ],
    },
  },
  {
    files: FRAMEWORK_ENTRY_FILES,
    rules: {
      "import/no-default-export": "off",
      "falcoin-conventions/export-matches-file-name": "off",
    },
  },
  {
    files: UI_PRIMITIVES,
    rules: {
      "react/no-multi-comp": "off",
      "falcoin-conventions/export-matches-file-name": "off",
      "no-restricted-syntax": ["error", ...RESTRICTED_SYNTAX],
      "react/destructuring-assignment": "off",
      "max-lines": "off",
    },
  },
  {
    files: TEST_FILES,
    rules: {
      "react/no-multi-comp": "off",
      "falcoin-conventions/export-matches-file-name": "off",
      "max-lines": "off",
      "max-lines-per-function": "off",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "allow" },
      ],
    },
  },
];
