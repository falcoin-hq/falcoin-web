/*
 * The name of a file announces what it exports: `users-table.tsx` exports the
 * component `UsersTable`, `use-sync-status.ts` exports the hook
 * `useSyncStatus`. Types are free; only exported values are checked.
 */
import path from "node:path";

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const HOOK_FILE = /^use-[a-z0-9-]+$/;

function baseNameOf(filename) {
  return path.basename(filename).split(".")[0];
}

function pascalCaseOf(kebabCase) {
  return kebabCase
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

function camelCaseOf(kebabCase) {
  const pascal = pascalCaseOf(kebabCase);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function exportedValueNames(declaration) {
  if (declaration.type === "FunctionDeclaration") {
    return [declaration.id];
  }
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations
      .map((declarator) => declarator.id)
      .filter((identifier) => identifier.type === "Identifier");
  }
  return [];
}

function exportedIdentifiers(node) {
  if (node.exportKind === "type") return [];
  if (node.declaration) return exportedValueNames(node.declaration);
  return node.specifiers
    .filter((specifier) => specifier.exportKind !== "type")
    .map((specifier) => specifier.exported);
}

function expectationFor(filename) {
  const baseName = baseNameOf(filename);
  if (HOOK_FILE.test(baseName)) {
    return { kind: "hook", name: camelCaseOf(baseName) };
  }
  if (filename.endsWith(".tsx")) {
    return { kind: "component", name: pascalCaseOf(baseName) };
  }
  return null;
}

function isChecked(identifier, expectation) {
  if (expectation.kind === "hook") return /^use[A-Z]/.test(identifier.name);
  return PASCAL_CASE.test(identifier.name);
}

export const exportMatchesFileName = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Requires the component of a .tsx file, or the hook of a use-*.ts file, to be named after the file",
    },
    schema: [],
    messages: {
      mismatch:
        "`{{actual}}` is exported from a file that announces `{{expected}}`: rename one of them, or move it to its own file.",
    },
  },
  create(context) {
    const expectation = expectationFor(context.filename);
    if (expectation === null) return {};

    return {
      ExportNamedDeclaration(node) {
        for (const identifier of exportedIdentifiers(node)) {
          if (!isChecked(identifier, expectation)) continue;
          if (identifier.name === expectation.name) continue;
          context.report({
            node: identifier,
            messageId: "mismatch",
            data: { actual: identifier.name, expected: expectation.name },
          });
        }
      },
    };
  },
};

export default {
  meta: { name: "falcoin-conventions" },
  rules: { "export-matches-file-name": exportMatchesFileName },
};
