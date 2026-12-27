import { renderHook } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useToastError } from "@/i18n/use-toast-error";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

afterEach(() => vi.restoreAllMocks());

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
