import { render } from "@testing-library/react";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";

import { AuthFailureToasts } from "@/components/auth/auth-failure-toasts";
import { Providers, authValue } from "@/test/render";
import { frMessage } from "@/test/intl";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

describe("AuthFailureToasts", () => {
  it("toasts an authentication failure in the active language, once", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const auth = authValue({
      failure: { title: "signOut", error: { code: "over_request_rate_limit" } },
    });

    render(
      <Providers auth={auth} locale="fr">
        <AuthFailureToasts />
      </Providers>,
    );

    expect(toast.error).toHaveBeenCalledWith(frMessage("toasts.auth.signOut"), {
      description: frMessage("errors.tooManyRequests"),
    });
    expect(auth.dismissFailure).toHaveBeenCalledTimes(1);
  });

  it("stays silent without a failure", () => {
    render(
      <Providers auth={authValue()}>
        <AuthFailureToasts />
      </Providers>,
    );

    expect(toast.error).not.toHaveBeenCalled();
  });
});
