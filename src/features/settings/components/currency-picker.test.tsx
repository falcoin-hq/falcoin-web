import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CurrencyPicker } from "@/features/settings/components/currency-picker";
import { CURRENCIES, currency } from "@/test/fixtures";

const cryptos = CURRENCIES.filter((entry) => entry.kind === "crypto");

async function optionsAfterTyping(query: string) {
  await userEvent.type(screen.getByRole("combobox"), query);
  const listbox = await screen.findByRole("listbox");
  return Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
    option.textContent?.trim(),
  );
}

describe("the currency picker", () => {
  it("tells two tokens with the same ticker apart by name and rank", async () => {
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={vi.fn()}
        currencies={cryptos}
        isInvalid={false}
      />,
    );

    expect(await optionsAfterTyping("ai")).toEqual([
      "AI — Gensyn (#596)",
      "AI — Sleepless AI (#894)",
    ]);
  });

  it("hands back the key of the currency picked", async () => {
    const onChange = vi.fn();
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={onChange}
        currencies={cryptos}
        isInvalid={false}
      />,
    );

    await optionsAfterTyping("gensyn");
    await userEvent.click(screen.getByRole("option", { name: /Gensyn/ }));

    await waitFor(() => expect(onChange).toHaveBeenCalledWith("900"));
  });

  it("says when a crypto has left the market list, and still offers it", async () => {
    const delisted = currency({
      id: 901,
      key: "old-coin",
      kind: "crypto",
      name: "Old Coin",
      symbol: "OLD",
      delisted_at: "2026-09-01T00:00:00Z",
    });
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={vi.fn()}
        currencies={[delisted]}
        isInvalid
      />,
    );

    await optionsAfterTyping("old");
    expect(screen.getByRole("option", { name: /Old Coin/ })).toHaveTextContent(
      "delisted",
    );
  });

  it("says so when nothing matches", async () => {
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={vi.fn()}
        currencies={cryptos}
        isInvalid={false}
      />,
    );

    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(await screen.findByText("No currency matches.")).toBeInTheDocument();
  });

  it("clears the value when the field is emptied, and flags itself invalid", async () => {
    const onChange = vi.fn();
    render(
      <CurrencyPicker
        id="c"
        value="900"
        onChange={onChange}
        currencies={cryptos}
        isInvalid
      />,
    );

    const field = screen.getByRole("combobox");
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.clear(field);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(""));
  });
});
