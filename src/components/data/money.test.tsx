import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Money } from "@/components/data/money";
import { ratesFrom } from "@/lib/valuation";
import { BITCOIN, EUR, USD, currency } from "@/test/fixtures";

const RATES = ratesFrom([
  { currency_id: USD.id, usd_value: 1 },
  { currency_id: EUR.id, usd_value: 1.25 },
  { currency_id: BITCOIN.id, usd_value: 80_000 },
]);

const inEuros = { base: EUR.id, baseCurrency: EUR, rates: RATES };

describe("Money", () => {
  it("shows the amount in the base currency, and the real one by its ticker", () => {
    render(
      <Money
        amount={0.25}
        currencyId={BITCOIN.id}
        currency={BITCOIN}
        {...inEuros}
      />,
    );

    expect(screen.getByText(/16[\s,.]?000[.,]00/)).toBeInTheDocument();
    expect(screen.getByText(/0[.,]25 BTC/)).toBeInTheDocument();
    expect(screen.queryByText(/bitcoin/)).not.toBeInTheDocument();
  });

  it("adds no second line when the amount is already in the base currency", () => {
    const { container } = render(
      <Money amount={100} currencyId={EUR.id} currency={EUR} {...inEuros} />,
    );
    expect(container.querySelectorAll("span > span")).toHaveLength(1);
  });

  it("names the asset beneath when it has a name of its own", () => {
    render(
      <Money
        amount={100}
        currencyId={EUR.id}
        currency={EUR}
        {...inEuros}
        label="Property fund"
      />,
    );
    expect(screen.getByText(/Property fund/)).toBeInTheDocument();
  });

  it("uses an old price, and says when it dates from", () => {
    render(
      <Money
        amount={1}
        currencyId={BITCOIN.id}
        currency={BITCOIN}
        {...inEuros}
        quotedAt={new Date("2026-01-01T12:00:00Z")}
        staleAfter={new Date("2026-09-26T12:00:00Z")}
      />,
    );

    expect(screen.getByText(/64[\s,.]?000[.,]00/)).toBeInTheDocument();
    expect(screen.getByText(/price of Jan 01, 2026/)).toBeInTheDocument();
  });

  it("falls back to the real amount, and says so, when there is no rate", () => {
    const xrp = currency({ id: 33, key: "xrp", kind: "crypto", symbol: "XRP" });
    render(
      <Money amount={1000} currencyId={xrp.id} currency={xrp} {...inEuros} />,
    );

    expect(screen.getByText(/1[\s,.]?000 XRP/)).toBeInTheDocument();
    expect(screen.getByText("no rate yet")).toBeInTheDocument();
  });

  it("prints a dash for no amount at all", () => {
    render(
      <Money amount={null} currencyId={EUR.id} currency={EUR} {...inEuros} />,
    );
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("names the asset beside the missing rate, aligned right when asked", () => {
    const xrp = currency({ id: 33, key: "xrp", kind: "crypto", symbol: "XRP" });
    const { container } = render(
      <Money
        amount={5}
        currencyId={xrp.id}
        currency={xrp}
        {...inEuros}
        label="Staked"
        align="right"
      />,
    );

    expect(screen.getByText("Staked · no rate yet")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("items-end");
  });

  it("does not call a price old when it is the newest one", () => {
    render(
      <Money
        amount={1}
        currencyId={BITCOIN.id}
        currency={BITCOIN}
        {...inEuros}
        quotedAt={new Date("2026-09-26T12:00:00Z")}
        staleAfter={new Date("2026-09-26T12:00:00Z")}
      />,
    );

    expect(screen.queryByText(/price of/)).not.toBeInTheDocument();
  });

  it("shows the bare number while the currency is still loading", () => {
    render(<Money amount={2} currencyId={33} {...inEuros} />);
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});
