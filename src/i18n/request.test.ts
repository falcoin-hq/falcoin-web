import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getRequestConfig: (factory: unknown) => factory,
}));

describe("the request configuration of the public pages", () => {
  it("uses the language of the page, and English for anything else", async () => {
    const { default: config } = (await import("@/i18n/request")) as unknown as {
      default: (input: {
        requestLocale: Promise<string | undefined>;
      }) => Promise<{ locale: string; messages: { login: { title: string } } }>;
    };

    const french = await config({ requestLocale: Promise.resolve("fr") });
    expect(french.locale).toBe("fr");
    expect(french.messages.login.title).toBe("Falcoin");

    expect(
      (await config({ requestLocale: Promise.resolve("de") })).locale,
    ).toBe("en");
    expect(
      (await config({ requestLocale: Promise.resolve(undefined) })).locale,
    ).toBe("en");
  });
});
