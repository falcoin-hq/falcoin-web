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
