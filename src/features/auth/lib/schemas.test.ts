import { describe, expect, it } from "vitest";

import {
  emailSchema,
  newPasswordSchema,
  signInSchema,
} from "@/features/auth/lib/schemas";

describe("newPasswordSchema", () => {
  it("accepts two matching passwords", () => {
    expect(
      newPasswordSchema.safeParse({
        password: "correct horse",
        confirmation: "correct horse",
      }).success,
    ).toBe(true);
  });

  it("reports the mismatch on the confirmation field", () => {
    const result = newPasswordSchema.safeParse({
      password: "correct horse",
      confirmation: "correct hors",
    });
    expect(result.error?.issues[0]).toMatchObject({
      path: ["confirmation"],
      message: "passwordsDiffer",
    });
  });

  it("holds a password between 8 and 72 characters", () => {
    const issueFor = (password: string): string | undefined =>
      newPasswordSchema.safeParse({ password, confirmation: password }).error
        ?.issues[0]?.message;

    expect(issueFor("short")).toBe("passwordTooShort");
    expect(issueFor("x".repeat(73))).toBe("passwordTooLong");
  });
});

describe("the email forms", () => {
  it("need a valid address, and a password to sign in", () => {
    expect(emailSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(
      signInSchema.safeParse({ email: "ada@example.test", password: "" }).error
        ?.issues[0]?.message,
    ).toBe("passwordRequired");
  });
});
