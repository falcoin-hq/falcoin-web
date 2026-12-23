import { describe, expect, it } from "vitest";

import { APP_ROLES, hasRoleAtLeast, rankOf } from "@/lib/roles";

describe("rankOf", () => {
  it("orders the ladder from member up to superadmin", () => {
    expect(rankOf("superadmin")).toBeGreaterThan(rankOf("admin"));
    expect(rankOf("admin")).toBeGreaterThan(rankOf("member"));
  });

  it("ranks an unknown or absent role below every real one", () => {
    for (const unknown of [null, undefined, "", "root", "Admin"]) {
      expect(rankOf(unknown)).toBeLessThan(rankOf("member"));
    }
  });
});

describe("hasRoleAtLeast", () => {
  it("lets every rank do what the ranks below it can", () => {
    expect(hasRoleAtLeast("superadmin", "admin")).toBe(true);
    expect(hasRoleAtLeast("superadmin", "member")).toBe(true);
    expect(hasRoleAtLeast("admin", "member")).toBe(true);
  });

  it("is satisfied by the exact rank asked for", () => {
    for (const role of APP_ROLES) {
      expect(hasRoleAtLeast(role, role)).toBe(true);
    }
  });

  it("refuses a rank below the one asked for", () => {
    expect(hasRoleAtLeast("admin", "superadmin")).toBe(false);
    expect(hasRoleAtLeast("member", "admin")).toBe(false);
  });

  it("refuses an unknown or absent role whatever is asked", () => {
    expect(hasRoleAtLeast(null, "member")).toBe(false);
    expect(hasRoleAtLeast(undefined, "member")).toBe(false);
    expect(hasRoleAtLeast("root", "member")).toBe(false);
  });
});
