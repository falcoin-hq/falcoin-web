import { describe, expect, it } from "vitest";

import {
  passkeyNameSchema,
  preferencesSchema,
  profileFormSchema,
} from "@/features/settings/lib/schemas";

const usernameValid = (username: string): boolean =>
  profileFormSchema.safeParse({ username }).success;

describe("profileFormSchema", () => {
  it("accepts what the generator produces", () => {
    expect(usernameValid("WittyFalcon4821")).toBe(true);
  });

  it("accepts letters, digits and underscore in any arrangement", () => {
    for (const username of ["ada", "ADA_99", "x_1", "a".repeat(30)]) {
      expect(usernameValid(username)).toBe(true);
    }
  });

  it("refuses anything shorter than three characters or longer than thirty", () => {
    expect(usernameValid("ab")).toBe(false);
    expect(usernameValid("a".repeat(31))).toBe(false);
  });

  it("refuses the punctuation the database check would reject", () => {
    for (const username of [
      "ada lovelace",
      "ada-lovelace",
      "ada@example",
      "ada.",
    ]) {
      expect(usernameValid(username)).toBe(false);
    }
  });
});

describe("preferencesSchema", () => {
  it("asks for a currency", () => {
    const result = preferencesSchema.safeParse({ base_currency_id: "" });
    expect(result.error?.issues[0]?.message).toBe("currencyRequired");
    expect(preferencesSchema.safeParse({ base_currency_id: "1" }).success).toBe(
      true,
    );
  });
});

describe("passkeyNameSchema", () => {
  it("asks for a name, trimmed, of sixty characters at most", () => {
    const messageOf = (name: string): string | undefined =>
      passkeyNameSchema.safeParse({ name }).error?.issues[0]?.message;

    expect(messageOf("  ")).toBe("passkeyNameRequired");
    expect(messageOf("a".repeat(61))).toBe("passkeyNameTooLong");
    expect(passkeyNameSchema.parse({ name: " Phone " })).toEqual({
      name: "Phone",
    });
  });
});
