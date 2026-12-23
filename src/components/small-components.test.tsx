import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BalanceCards } from "@/components/accounts/balance-cards";
import { RatesNotice } from "@/components/accounts/rates-notice";
import { GoogleIcon } from "@/components/auth/google-icon";
import { ProviderIcon } from "@/components/auth/provider-icon";
import { TotpCodeField } from "@/components/auth/totp-code-field";
import { PageHeader } from "@/components/data/page-header";
import { SearchInput } from "@/components/data/search-input";
import {
  FormField,
  SelectControl,
  selectedValueOrEmpty,
} from "@/components/form/form-field";
import { Spinner } from "@/components/spinner";
import { EUR } from "@/test/fixtures";
import type { Valuation } from "@/lib/valuation";

describe("Spinner", () => {
  it("is busy and says nothing, so it needs no language", () => {
    render(<Spinner />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});

describe("PageHeader", () => {
  it("shows the title, the description and the actions", () => {
    render(
      <PageHeader title="Accounts" description="What you own.">
        <button type="button">Add</button>
      </PageHeader>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Accounts" }),
    ).toBeInTheDocument();
    expect(screen.getByText("What you own.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });

  it("renders only the title when that is all there is", () => {
    const { container } = render(<PageHeader title="Settings" />);
    expect(container.querySelectorAll("p")).toHaveLength(0);
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});

describe("SearchInput", () => {
  it("is labelled by its placeholder and reports every keystroke", async () => {
    const onChange = vi.fn();
    render(
      <SearchInput
        value=""
        onChange={onChange}
        placeholder="Search accounts…"
      />,
    );

    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search accounts…" }),
      "a",
    );
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("falls back on a generic placeholder", () => {
    render(<SearchInput value="" onChange={vi.fn()} />);
    expect(
      screen.getByRole("searchbox", { name: "Search…" }),
    ).toBeInTheDocument();
  });
});

describe("FormField", () => {
  it("translates a validation key, with its value", () => {
    render(
      <FormField label="Amount" htmlFor="amount" error="amountDecimals:2">
        <input id="amount" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "A positive amount, with at most 2 decimals",
    );
  });

  it("says a value is invalid rather than show an unknown key", () => {
    render(
      <FormField label="Name" htmlFor="name" error="someServerText">
        <input id="name" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This value is not valid.",
    );
  });

  it("shows a message that is already translated as it is", () => {
    render(
      <FormField
        label="Code"
        htmlFor="code"
        message="That code was not accepted."
      >
        <input id="code" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "That code was not accepted.",
    );
  });

  it("shows the error rather than the hint when there is one", () => {
    render(
      <FormField
        label="Name"
        htmlFor="name"
        error="accountNameRequired"
        hint="Any name"
      >
        <input id="name" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Give it a name you will recognise",
    );
    expect(screen.queryByText("Any name")).not.toBeInTheDocument();
  });

  it("shows the hint, or nothing, when there is no error", () => {
    const { rerender } = render(
      <FormField label="Name" htmlFor="name" hint="Any name">
        <input id="name" />
      </FormField>,
    );
    expect(screen.getByText("Any name")).toBeInTheDocument();

    rerender(
      <FormField label="Name" htmlFor="name">
        <input id="name" />
      </FormField>,
    );
    expect(screen.queryByText("Any name")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });
});

describe("SelectControl", () => {
  const options = [
    { value: "eur", label: "Euro" },
    { value: "usd", label: "US dollar" },
  ];

  it("hands back the option picked", async () => {
    const onChange = vi.fn();
    render(
      <SelectControl id="c" value="" onChange={onChange} options={options} />,
    );

    expect(screen.getByRole("combobox")).toHaveTextContent("Select…");
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "US dollar" }),
    );

    expect(onChange).toHaveBeenCalledWith("usd");
  });

  it("reads a cleared selection as an empty value", () => {
    expect(selectedValueOrEmpty(null)).toBe("");
    expect(selectedValueOrEmpty("eur")).toBe("eur");
  });

  it("can be disabled and flagged as invalid", () => {
    render(
      <SelectControl
        id="c"
        value="eur"
        onChange={vi.fn()}
        options={options}
        disabled
        invalid
        placeholder="Pick one"
      />,
    );

    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveTextContent("Euro");
  });
});

describe("TotpCodeField", () => {
  it("keeps six digits and nothing else", async () => {
    const onChange = vi.fn();
    render(<TotpCodeField value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText("Six-digit code"), {
      target: { value: "1a2 3-45678" },
    });

    expect(onChange).toHaveBeenLastCalledWith("123456");
  });

  it("flags itself invalid and shows the reason", () => {
    render(
      <TotpCodeField
        id="code"
        label="Code"
        value="12"
        onChange={vi.fn()}
        error="That code was not accepted."
      />,
    );

    expect(screen.getByLabelText("Code")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That code was not accepted.",
    );
  });
});

describe("ProviderIcon", () => {
  it("draws Google's mark for Google, a wallet for a wallet, a letter for email", () => {
    const { container, rerender } = render(<ProviderIcon method="google" />);
    expect(container.querySelectorAll("path")).toHaveLength(4);

    rerender(<ProviderIcon method="email" className="size-6" />);
    expect(container.querySelector("svg")).toHaveClass("lucide-mail", "size-6");

    rerender(<ProviderIcon method="web3" />);
    expect(container.querySelector("svg")).toHaveClass("lucide-wallet");
  });
});

describe("GoogleIcon", () => {
  it("is decorative", () => {
    const { container } = render(<GoogleIcon className="size-4" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden");
  });
});

describe("RatesNotice", () => {
  it("says nothing while the rates load", () => {
    const { container } = render(
      <RatesNotice
        refreshed={{ fiat: null, crypto: null }}
        error={null}
        loading
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("says why amounts are not converted when the rates failed", () => {
    render(
      <RatesNotice
        refreshed={{ fiat: null, crypto: null }}
        error={new TypeError("Failed to fetch")}
        loading={false}
      />,
    );
    expect(
      screen.getByText(/could not be read \(The service could not be reached/),
    ).toBeInTheDocument();
  });

  it("dates each kind of rate, or says it has none", () => {
    const { rerender } = render(
      <RatesNotice
        refreshed={{ fiat: new Date("2026-10-02T16:00:00Z"), crypto: null }}
        error={null}
        loading={false}
      />,
    );
    expect(
      screen.getByText(
        /fiat at the ECB rates of Oct 02, 2026; no crypto price yet/,
      ),
    ).toBeInTheDocument();

    rerender(
      <RatesNotice
        refreshed={{ fiat: null, crypto: new Date("2026-10-04T09:00:00Z") }}
        error={null}
        loading={false}
      />,
    );
    expect(
      screen.getByText(
        /no fiat rate yet; crypto at the prices of Oct 04, 2026/,
      ),
    ).toBeInTheDocument();
  });
});

describe("BalanceCards", () => {
  const split = (total: number, liquid: number) => ({
    total,
    liquid,
    nonLiquid: total - liquid,
  });

  const valuation = (unpriced: number): Valuation => ({
    ...split(1500, 1000),
    byType: {
      bank: split(1000, 1000),
      crypto: split(0, 0),
      other: split(500, 0),
    },
    unpriced: Array.from({ length: unpriced }, () => ({}) as never),
  });

  it("shows placeholders while loading", () => {
    render(<BalanceCards valuation={null} base={EUR} loading />);
    expect(screen.queryByText(/€/)).not.toBeInTheDocument();
    expect(screen.getByText("Total wealth")).toBeInTheDocument();
  });

  it("splits the total by type and by liquidity", () => {
    render(
      <BalanceCards valuation={valuation(0)} base={EUR} loading={false} />,
    );

    expect(screen.getAllByText(/1[\s,.]?500[.,]00/)).toHaveLength(1);
    expect(screen.getAllByText(/500[.,]00/).length).toBeGreaterThan(1);
    expect(screen.queryByText(/no rate yet/)).not.toBeInTheDocument();
  });

  it("counts the assets left out for want of a rate", () => {
    const { rerender } = render(
      <BalanceCards valuation={valuation(1)} base={EUR} loading={false} />,
    );
    expect(
      screen.getByText("1 asset has no rate yet and is not counted"),
    ).toBeInTheDocument();

    rerender(
      <BalanceCards valuation={valuation(3)} base={EUR} loading={false} />,
    );
    expect(
      screen.getByText("3 assets have no rate yet and are not counted"),
    ).toBeInTheDocument();
  });
});
