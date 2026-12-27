import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PreferencesCard } from "@/features/settings/components/preferences-card";
import type { Currency } from "@/features/settings/lib/currencies";
import { CURRENCIES, currency } from "@/test/fixtures";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

const setBaseCurrency = vi.fn();
const toastError = vi.fn();
const success = vi.fn();
const listed = vi.hoisted(() => ({ currencies: null as Currency[] | null }));

vi.mock("@/features/settings/hooks/use-currencies", () => ({
  useCurrencies: () => ({
    data: listed.currencies,
    isLoading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));
vi.mock("@/features/settings/lib/repositories", () => ({
  setBaseCurrency: (...args: unknown[]) => setBaseCurrency(...args),
}));
vi.mock("@/i18n/use-toast-error", () => ({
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

beforeEach(() => {
  listed.currencies = [...CURRENCIES, KUNA];
  setBaseCurrency.mockResolvedValue(undefined);
});

async function options(
  name = "Show currencies",
): Promise<(string | undefined)[]> {
  await userEvent.click(screen.getByRole("button", { name }));
  const listbox = await screen.findByRole("listbox");
  return Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
    option.textContent?.trim(),
  );
}

async function pickUsd(): Promise<void> {
  await options();
  await userEvent.click(screen.getByRole("option", { name: /USD/ }));
}

describe("the preferences card", () => {
  it("offers the fiat currencies still published", async () => {
    renderWithAuth(<PreferencesCard userId="user-1" baseCurrencyId={1} />);

    expect(await options()).toEqual(["EUR — Euro", "USD — US dollar"]);
  });

  it("keeps a delisted currency for whoever already has it", async () => {
    renderWithAuth(
      <PreferencesCard userId="user-1" baseCurrencyId={KUNA.id} />,
    );

    expect(await options()).toContain("HRK — Croatian kunadelisted");
  });

  it("saves the currency picked, names it, and reloads the profile", async () => {
    const { auth } = renderWithAuth(
      <PreferencesCard userId="user-1" baseCurrencyId={1} />,
    );

    const save = screen.getByRole("button", { name: "Save preferences" });
    expect(save).toBeDisabled();

    await pickUsd();
    await userEvent.click(save);

    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(setBaseCurrency).toHaveBeenCalledWith("user-1", 2);
    expect(success).toHaveBeenCalledWith("Amounts are now shown in USD");
  });

  it("refuses to save without a currency", async () => {
    renderWithAuth(<PreferencesCard userId="user-1" baseCurrencyId={1} />);

    await userEvent.clear(screen.getByRole("combobox"));
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    expect(await screen.findByText("Choose a currency")).toBeInTheDocument();
    expect(setBaseCurrency).not.toHaveBeenCalled();
  });

  it("reports a refusal, and keeps the profile as it was", async () => {
    setBaseCurrency.mockRejectedValueOnce(new Error("refused"));
    const { auth } = renderWithAuth(
      <PreferencesCard userId="user-1" baseCurrencyId={1} />,
    );

    await pickUsd();
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "savePreferences",
        expect.any(Error),
      ),
    );
    expect(auth.refreshProfile).not.toHaveBeenCalled();
  });

  it("says it is saved without naming a currency it cannot find", async () => {
    const { auth, rerender } = renderWithAuth(
      <PreferencesCard userId="user-1" baseCurrencyId={1} />,
    );
    await pickUsd();

    listed.currencies = CURRENCIES.filter((entry) => entry.id !== 2);
    rerender(<PreferencesCard userId="user-1" baseCurrencyId={1} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Save preferences" }),
    );

    await waitFor(() => expect(auth.refreshProfile).toHaveBeenCalled());
    expect(success).toHaveBeenCalledWith("Preferences saved");
  });

  it("speaks French when the language is French", async () => {
    renderWithAuth(
      <PreferencesCard userId="user-1" baseCurrencyId={1} />,
      {},
      "fr",
    );

    expect(
      screen.getByText(frMessage("preferences.title")),
    ).toBeInTheDocument();
    expect(await options(frMessage("currencyPicker.show"))).toHaveLength(2);
  });

  it("waits for the currencies without offering any", () => {
    listed.currencies = null;
    renderWithAuth(<PreferencesCard userId="user-1" baseCurrencyId={1} />);

    expect(screen.getByRole("combobox")).toHaveValue("");
  });
});
