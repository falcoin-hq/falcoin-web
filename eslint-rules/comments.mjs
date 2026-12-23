const ALLOWED_DIRECTIVES = [
  /^\s*@ts-expect-error\s+\S/,
  /^\/\s*<reference\s/,
  /^\s*@vitest-environment\s/,
  /gitleaks:allow/,
];

const FORBIDDEN_DIRECTIVES = /^\s*(?:v8|istanbul|c8)\s+ignore\b/;

function isAllowedDirective(comment) {
  return ALLOWED_DIRECTIVES.some((pattern) => pattern.test(comment.value));
}

function isHeader(comment, firstToken) {
  return firstToken === null || comment.range[1] <= firstToken.range[0];
}

export const onlyHeaderComments = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Allows comments only before the first statement of a file, plus a short list of tool directives",
    },
    schema: [],
    messages: {
      insideCode:
        "Comments are only allowed as a file header. Let names carry the intent.",
      coverageExclusion: "Coverage exclusions are not allowed.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;

    return {
      Program() {
        const firstToken = sourceCode.ast.tokens[0] ?? null;

        for (const comment of sourceCode.getAllComments()) {
          if (FORBIDDEN_DIRECTIVES.test(comment.value)) {
            context.report({
              loc: comment.loc,
              messageId: "coverageExclusion",
            });
            continue;
          }
          if (isHeader(comment, firstToken) || isAllowedDirective(comment)) {
            continue;
          }
          context.report({ loc: comment.loc, messageId: "insideCode" });
        }
      },
    };
  },
};

export default {
  meta: { name: "falcoin-comments" },
  rules: { "only-header-comments": onlyHeaderComments },
};
