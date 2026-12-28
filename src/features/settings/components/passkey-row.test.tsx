import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PasskeyRow } from "@/features/settings/components/passkey-row";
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
};

const onChange = vi.fn();

function renderRow(locale: "en" | "fr" = "en"): void {
  renderWithAuth(
    <ul>
      <PasskeyRow passkey={PHONE} onChange={onChange} />
    </ul>,
    {},
    locale,
  );
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("renaming a passkey", () => {
  it("saves the new name, trimmed, then reloads the list", async () => {
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Rename Phone" }));
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByLabelText("Name");
    expect(field).toHaveValue("Phone");
    await userEvent.clear(field);
    await userEvent.type(field, " Work laptop ");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Passkey renamed"),
    );
    expect(fakeSupabase.auth.passkey.update).toHaveBeenCalledWith({
      passkeyId: "phone",
      friendlyName: "Work laptop",
    });
    expect(onChange).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks for a name before asking the server", async () => {
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Rename Phone" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.clear(within(dialog).getByLabelText("Name"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await within(dialog).findByText("Give it a name")).toBeVisible();
    expect(fakeSupabase.auth.passkey.update).not.toHaveBeenCalled();
  });

  it("reports a refused name, and keeps the dialog open", async () => {
    fakeSupabase.auth.passkey.update.mockResolvedValueOnce({
      data: null,
      error: { code: "validation_failed" },
    });
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Rename Phone" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Could not rename the passkey",
        expect.anything(),
      ),
    );
    expect(dialog).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("deleting a passkey", () => {
  it("deletes it once confirmed, then reloads the list", async () => {
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Delete Phone" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Phone will no longer sign you in.");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Passkey deleted"),
    );
    expect(fakeSupabase.auth.passkey.delete).toHaveBeenCalledWith({
      passkeyId: "phone",
    });
    expect(onChange).toHaveBeenCalled();
  });

  it("asks for the second factor when the session has not answered it, and keeps the passkey", async () => {
    fakeSupabase.auth.passkey.delete.mockResolvedValueOnce({
      data: null,
      error: { code: "insufficient_aal", status: 403 },
    });
    renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Delete Phone" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not delete the passkey", {
        description:
          "This needs your second factor: sign out, then sign in again and enter the code of your authenticator app.",
      }),
    );
    expect(
      within(dialog).getByRole("button", { name: "Delete" }),
    ).toBeEnabled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("speaks French when the language is French", async () => {
    renderRow("fr");

    await userEvent.click(
      screen.getByRole("button", {
        name: frMessage("settings.passkeys.delete.trigger").replace(
          "{name}",
          "Phone",
        ),
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: frMessage("settings.passkeys.delete.title"),
      }),
    ).toBeInTheDocument();
  });
});
