import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PreferencesCard } from "@/components/entities/preferences-card";
import { CURRENCIES as LISTED, currency } from "@/test/fixtures";

const setBaseCurrency = vi.fn();
const toastError = vi.fn();
const success = vi.fn();

vi.mock("@/lib/repositories", () => ({
  profilesRepository: {
    setBaseCurrency: (...args: unknown[]) => setBaseCurrency(...args),
  },
}));
vi.mock("@/i18n/use-error-messages", async (original) => ({
  ...(await original<typeof import("@/i18n/use-error-messages")>()),
  useToastError: () => toastError,
}));
vi.mock("sonner", () => ({
  toast: { success: (...a: unknown[]) => success(...a) },
}));

const KUNA = currency({
  id: 40,
  key: "HRK",
  kind: "fiat",
  name: "Croatian kuna",
  delisted_at: "2023-01-01T00:00:00Z",
});
const CURRENCIES = [...LISTED, KUNA];

beforeEach(() => {
  setBaseCurrency.mockResolvedValue(undefined);
});

async function options() {
  await userEvent.click(
    screen.getByRole("button", { name: "Show currencies" }),
  );
  const listbox = await screen.findByRole("listbox");
  return Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
    option.textContent?.trim(),
  );
}

describe("the preferences card", () => {
  it("offers the fiat currencies still published", async () => {
    render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES}
        onSaved={vi.fn()}
      />,
    );

    expect(await options()).toEqual(["EUR — Euro", "USD — US dollar"]);
  });

  it("keeps a delisted currency for whoever already has it", async () => {
    render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={KUNA.id}
        currencies={CURRENCIES}
        onSaved={vi.fn()}
      />,
    );

    expect(await options()).toContain("HRK — Croatian kunadelisted");
  });

  it("saves the currency picked, and names it", async () => {
    const onSaved = vi.fn();
    render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES}
        onSaved={onSaved}
      />,
    );

    const save = screen.getByRole("button", { name: "Save preferences" });
    expect(save).toBeDisabled();

    await options();
    await userEvent.click(screen.getByRole("option", { name: /USD/ }));
    await userEvent.click(save);

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(setBaseCurrency).toHaveBeenCalledWith("user-1", 2);
    expect(success).toHaveBeenCalledWith("Amounts are now shown in USD");
  });

  it("refuses to save without a currency", async () => {
    render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES}
        onSaved={vi.fn()}
      />,
    );

    await userEvent.clear(screen.getByRole("combobox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    expect(await screen.findByText("Choose a currency")).toBeInTheDocument();
    expect(setBaseCurrency).not.toHaveBeenCalled();
  });

  it("reports a refusal", async () => {
    setBaseCurrency.mockRejectedValueOnce(new Error("refused"));
    render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES}
        onSaved={vi.fn()}
      />,
    );

    await options();
    await userEvent.click(screen.getByRole("option", { name: /USD/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "savePreferences",
        expect.any(Error),
      ),
    );
  });

  it("says it is saved without naming a currency it cannot find", async () => {
    const onSaved = vi.fn();
    const { rerender } = render(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES}
        onSaved={onSaved}
      />,
    );
    await options();
    await userEvent.click(screen.getByRole("option", { name: /USD/ }));

    rerender(
      <PreferencesCard
        userId="user-1"
        baseCurrency={1}
        currencies={CURRENCIES.filter((entry) => entry.id !== 2)}
        onSaved={onSaved}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(success).toHaveBeenCalledWith("Preferences saved");
  });
});
