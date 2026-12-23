import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";

import plugin, { onlyHeaderComments } from "./comments.mjs";

const ENVIRONMENT_DIRECTIVE = ["@vitest", "environment"].join("-");

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe("the falcoin-comments plugin", () => {
  it("names its single rule", () => {
    if (plugin.rules["only-header-comments"] !== onlyHeaderComments) {
      throw new Error("the plugin does not expose only-header-comments");
    }
  });
});

ruleTester.run("only-header-comments", onlyHeaderComments, {
  valid: [
    "/* What this file is for. */\nconst answer = 42;",
    "// What this file is for.\n// On two lines.\nexport const answer = 42;",
    '/// <reference types="vitest" />\nconst answer = 42;',
    "const answer = 42;\n// @ts-expect-error the library types the callback wrongly\ncall(answer);",
    "const fixture = 'sb_secret_example'; // gitleaks:allow",
    `/**\n * ${ENVIRONMENT_DIRECTIVE} jsdom\n */\nconst answer = 42;`,
    `const answer = 42;\n/* ${ENVIRONMENT_DIRECTIVE} node */`,
    "",
    "// A file holding nothing but its header.",
  ],
  invalid: [
    {
      code: "const answer = 42;\n// explains the answer\nuse(answer);",
      errors: [{ messageId: "insideCode" }],
    },
    {
      code: "function sum(a, b) {\n  /* adds */\n  return a + b;\n}",
      errors: [{ messageId: "insideCode" }],
    },
    {
      code: "const view = <div>{/* a JSX comment */}</div>;",
      errors: [{ messageId: "insideCode" }],
    },
    {
      code: "const answer = 42; // trailing",
      errors: [{ messageId: "insideCode" }],
    },
    {
      code: "const answer = 42;\n// @ts-expect-error\ncall(answer);",
      errors: [{ messageId: "insideCode" }],
    },
    {
      code: "/* istanbul ignore file */\nconst answer = 42;",
      errors: [{ messageId: "coverageExclusion" }],
    },
    {
      code: "const answer = 42;\n/* v8 ignore next */\nuse(answer);",
      errors: [{ messageId: "coverageExclusion" }],
    },
    {
      code: "// c8 ignore start\nconst answer = 42;",
      errors: [{ messageId: "coverageExclusion" }],
    },
  ],
});
