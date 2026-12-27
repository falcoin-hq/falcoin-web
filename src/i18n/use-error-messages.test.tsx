import { renderHook } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useErrorMessage, useToastError } from "@/i18n/use-error-messages";
import { IntlWrapper, frMessage } from "@/test/intl";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

afterEach(() => vi.restoreAllMocks());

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

describe("useToastError", () => {
  it("toasts the translated title and reason, and logs the cause", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { result } = renderHook(() => useToastError());
    const cause = { code: "weak_password" };

    result.current("setPassword", cause);

    expect(toast.error).toHaveBeenCalledWith("Could not set the new password", {
      description: "Choose a stronger password.",
    });
    expect(log).toHaveBeenCalledWith("[app] setPassword:", cause);
  });
});
