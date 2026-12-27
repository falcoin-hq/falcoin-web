import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";

import plugin, { exportMatchesFileName } from "./export-name.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const COMPONENT_FILE = "src/features/users/components/users-table.tsx";
const HOOK_FILE = "src/features/sync/hooks/use-sync-status.ts";
const PLAIN_FILE = "src/lib/format.ts";

describe("the falcoin-conventions plugin", () => {
  it("names its rule", () => {
    if (plugin.rules["export-matches-file-name"] !== exportMatchesFileName) {
      throw new Error("the plugin does not expose export-matches-file-name");
    }
  });
});

ruleTester.run("export-matches-file-name", exportMatchesFileName, {
  valid: [
    {
      filename: COMPONENT_FILE,
      code: "export function UsersTable() { return null; }",
    },
    {
      filename: COMPONENT_FILE,
      code: "export const UsersTable = () => null;",
    },
    {
      filename: COMPONENT_FILE,
      code: "function UsersTable() { return null; }\nexport { UsersTable };",
    },
    {
      filename: COMPONENT_FILE,
      code: "export type UsersTableProps = { id: string };\nexport function UsersTable() { return null; }",
    },
    {
      filename: COMPONENT_FILE,
      code: "export const USER_COLUMNS = [];\nexport function sortUsers() {}",
    },
    {
      filename: COMPONENT_FILE,
      code: "type Row = { id: string };\nexport type { Row };",
    },
    {
      filename: COMPONENT_FILE,
      code: "export { type Row } from './row';",
    },
    {
      filename: COMPONENT_FILE,
      code: "const [first] = [1];\nexport const { a } = { a: first };",
    },
    {
      filename: COMPONENT_FILE,
      code: "export class Store {}",
    },
    {
      filename: HOOK_FILE,
      code: "export function useSyncStatus() {}",
    },
    {
      filename: HOOK_FILE,
      code: "export const SYNC_INTERVAL = 1;\nexport function useSyncStatus() {}",
    },
    {
      filename: "src/hooks/use-url-param.tsx",
      code: "export function useUrlParam() {}\nexport const Value = 1;",
    },
    {
      filename: PLAIN_FILE,
      code: "export function Format() {}",
    },
  ],
  invalid: [
    {
      filename: COMPONENT_FILE,
      code: "export function UserRow() { return null; }",
      errors: [{ messageId: "mismatch" }],
    },
    {
      filename: COMPONENT_FILE,
      code: "const UserRow = () => null;\nexport { UserRow };",
      errors: [{ messageId: "mismatch" }],
    },
    {
      filename: COMPONENT_FILE,
      code: "export function UsersTable() { return null; }\nexport const UserRow = () => null;",
      errors: [{ messageId: "mismatch" }],
    },
    {
      filename: HOOK_FILE,
      code: "export function useSync() {}",
      errors: [{ messageId: "mismatch" }],
    },
  ],
});
