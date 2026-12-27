import { describe, expect, it } from "vitest";

import {
  profileSchema,
  resetPasswordSchema,
  usernameSchema,
} from "@/lib/schemas";

function issueFor(
  result: {
    success: boolean;
    error?: { issues: readonly { path: PropertyKey[]; message: string }[] };
  },
  field: string,
) {
  return result.error?.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("usernameSchema", () => {
  it("accepts what the generator produces", () => {
    expect(usernameSchema.safeParse("WittyFalcon4821").success).toBe(true);
  });

  it("accepts letters, digits and underscore in any arrangement", () => {
    for (const username of ["ada", "ADA_99", "x_1", "a".repeat(30)]) {
      expect(usernameSchema.safeParse(username).success).toBe(true);
    }
  });

  it("refuses anything shorter than three characters", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });

  it("refuses anything longer than thirty", () => {
    expect(usernameSchema.safeParse("a".repeat(31)).success).toBe(false);
  });

  it("refuses the punctuation the database check would reject", () => {
    for (const username of [
      "ada lovelace",
      "ada-lovelace",
      "ada@example",
      "ada.",
    ]) {
      expect(usernameSchema.safeParse(username).success).toBe(false);
    }
  });
});

describe("resetPasswordSchema", () => {
  it("accepts two matching passwords", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "correct horse",
        confirmation: "correct horse",
      }).success,
    ).toBe(true);
  });

  it("reports the mismatch on the confirmation field", () => {
    const result = resetPasswordSchema.safeParse({
      password: "correct horse",
      confirmation: "correct hors",
    });
    expect(issueFor(result, "confirmation")).toBe("passwordsDiffer");
  });
});

describe("profileSchema", () => {
  it("accepts a profile with only a username", () => {
    expect(
      profileSchema.safeParse({ username: "WittyFalcon4821" }).success,
    ).toBe(true);
  });

  it("refuses a username the database would reject", () => {
    expect(profileSchema.safeParse({ username: "a b" }).success).toBe(false);
  });
});
