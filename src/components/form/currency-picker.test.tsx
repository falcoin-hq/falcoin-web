import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  CurrencyPicker,
  matchesCurrency,
} from "@/components/form/currency-picker";
import { CATALOG, currency } from "@/test/fixtures";

const cryptos = CATALOG.currencies.filter((entry) => entry.kind === "crypto");

async function optionsAfterTyping(query: string) {
  await userEvent.type(screen.getByRole("combobox"), query);
  const listbox = await screen.findByRole("listbox");
  return Array.from(listbox.querySelectorAll('[role="option"]')).map((option) =>
    option.textContent?.trim(),
  );
}

describe("matchesCurrency", () => {
  const gensyn = cryptos.find((entry) => entry.key === "gensyn")!;

  it("matches the ticker, the name and the key, whatever the case", () => {
    expect(matchesCurrency(gensyn, "ai")).toBe(true);
    expect(matchesCurrency(gensyn, "GENS")).toBe(true);
    expect(matchesCurrency(gensyn, "btc")).toBe(false);
  });

  it("matches everything on an empty query", () => {
    expect(matchesCurrency(gensyn, "  ")).toBe(true);
  });
});

describe("the currency picker", () => {
  it("tells two tokens with the same ticker apart by name and rank", async () => {
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={vi.fn()}
        currencies={cryptos}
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
      cmc_id: 7,
      delisted_at: "2026-09-01T00:00:00Z",
    });
    render(
      <CurrencyPicker
        id="c"
        value=""
        onChange={vi.fn()}
        currencies={[delisted]}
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
      />,
    );

    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(await screen.findByText("No currency matches.")).toBeInTheDocument();
  });
});
