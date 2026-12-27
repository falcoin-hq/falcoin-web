import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useErrorMessage } from "@/i18n/use-error-message";
import { frMessage, IntlWrapper } from "@/test/intl";

describe("useErrorMessage", () => {
  it("translates an error into the active language", () => {
    const { result } = renderHook(() => useErrorMessage(), {
      wrapper: ({ children }) => (
        <IntlWrapper locale="fr">{children}</IntlWrapper>
      ),
    });

    expect(result.current({ code: "invalid_credentials" })).toBe(
      frMessage("errors.invalidCredentials"),
    );
    expect(result.current({ code: "XX000" })).toBe(
      frMessage("errors.unknownCode").replace("{code}", "XX000"),
    );
    expect(result.current(new TypeError("Failed to fetch"))).toBe(
      frMessage("errors.network"),
    );
  });
});

describe("the messages of a refused Edge Function", () => {
  const CODES = [
    ["users.usernameMismatch", "usernameMismatch"],
    ["users.superadminProtected", "superadminProtected"],
    ["users.notFound", "accountNotFound"],
    ["auth.invalidSession", "sessionExpired"],
    ["server.notConfigured", "serviceNotConfigured"],
    ["server.failed", "serviceFailed"],
  ] as const;

  function describeIn(locale: "en" | "fr"): (error: unknown) => string {
    const { result } = renderHook(() => useErrorMessage(), {
      wrapper: ({ children }) => (
        <IntlWrapper locale={locale}>{children}</IntlWrapper>
      ),
    });
    return result.current;
  }

  it("say what happened in English", () => {
    const describe = describeIn("en");

    expect(describe({ code: "users.usernameMismatch" })).toBe(
      "The username you typed does not match this account.",
    );
    expect(describe({ code: "request.malformedBody" })).toBe(
      "The service refused the request (code request.malformedBody). Reload the page and try again.",
    );
    expect(describe({ code: "users.unheardOf" })).toBe(
      "Something went wrong (code users.unheardOf). Try again, and tell us if it persists.",
    );
  });

  it("say it in French too", () => {
    const describe = describeIn("fr");

    for (const [code, key] of CODES) {
      expect(describe({ code })).toBe(frMessage(`errors.${key}`));
    }
    expect(describe({ code: "request.invalidParameters" })).toBe(
      frMessage("errors.requestRefused").replace(
        "{code}",
        "request.invalidParameters",
      ),
    );
  });
});
