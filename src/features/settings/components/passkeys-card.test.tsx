import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PasskeysCard } from "@/features/settings/components/passkeys-card";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("sonner", () => ({ toast }));

const PHONE = {
  id: "phone",
  friendly_name: "Phone",
  created_at: "2026-12-01T10:00:00.000Z",
  last_used_at: "2026-12-20T10:00:00.000Z",
};
const UNNAMED = {
  id: "key",
  friendly_name: null,
  created_at: "2026-12-02T10:00:00.000Z",
};

const SECOND_FACTOR_FIRST =
  "This needs your second factor: sign out, then sign in again and enter the code of your authenticator app.";

function holdPasskeys(rows: unknown[]): void {
  fakeSupabase.auth.passkey.list.mockResolvedValue({ data: rows, error: null });
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubGlobal("PublicKeyCredential", class {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the passkeys card", () => {
  it("says the account has no passkey yet, and offers to add one", async () => {
    renderWithAuth(<PasskeysCard />);

    expect(await screen.findByText("No passkey yet.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add a passkey" }),
    ).toBeInTheDocument();
  });

  it("lists each passkey with its name, or a generic one, and its dates", async () => {
    holdPasskeys([PHONE, UNNAMED]);
    renderWithAuth(<PasskeysCard />);

    const list = await screen.findByRole("list", { name: "Your passkeys" });
    const [phone, key] = within(list).getAllByRole("listitem");
    expect(phone).toHaveTextContent("Phone");
    expect(phone).toHaveTextContent(/Added .+ · last used /);
    expect(key).toHaveTextContent("Passkey");
    expect(key).not.toHaveTextContent("last used");
  });

  it("adds a passkey from this device, then reloads the list", async () => {
    renderWithAuth(<PasskeysCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Add a passkey" }),
    );

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Passkey added"),
    );
    expect(fakeSupabase.auth.registerPasskey).toHaveBeenCalledTimes(1);
    expect(fakeSupabase.auth.passkey.list).toHaveBeenCalledTimes(2);
  });

  it("says nothing when the browser's prompt is dismissed", async () => {
    fakeSupabase.auth.registerPasskey.mockResolvedValueOnce({
      data: null,
      error: { name: "NotAllowedError" },
    });
    renderWithAuth(<PasskeysCard />);

    const add = await screen.findByRole("button", { name: "Add a passkey" });
    await userEvent.click(add);

    await waitFor(() => expect(add).toBeEnabled());
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("asks for the second factor when the session has not answered it", async () => {
    fakeSupabase.auth.registerPasskey.mockResolvedValueOnce({
      data: null,
      error: { code: "insufficient_aal", status: 403 },
    });
    renderWithAuth(<PasskeysCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Add a passkey" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not add the passkey", {
        description: SECOND_FACTOR_FIRST,
      }),
    );
  });

  it("explains that this page cannot use passkeys", async () => {
    vi.unstubAllGlobals();
    renderWithAuth(<PasskeysCard />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Add a passkey" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Passkeys are not available on this page",
    );
    expect(fakeSupabase.auth.registerPasskey).not.toHaveBeenCalled();
  });

  it("says why the passkeys could not be read, and tries again on request", async () => {
    fakeSupabase.auth.passkey.list
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({ data: [PHONE], error: null });
    renderWithAuth(<PasskeysCard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The service could not be reached.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("list", { name: "Your passkeys" }),
    ).toBeInTheDocument();
  });

  it("speaks French when the language is French", async () => {
    holdPasskeys([UNNAMED]);
    renderWithAuth(<PasskeysCard />, {}, "fr");

    expect(
      await screen.findByRole("list", {
        name: frMessage("settings.passkeys.list"),
      }),
    ).toHaveTextContent(frMessage("settings.passkeys.unnamed"));
    expect(
      screen.getByRole("button", { name: frMessage("settings.passkeys.add") }),
    ).toBeInTheDocument();
  });
});
