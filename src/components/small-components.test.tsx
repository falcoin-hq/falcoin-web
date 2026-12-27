import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GoogleIcon } from "@/components/auth/google-icon";
import { ProviderIcon } from "@/components/auth/provider-icon";
import { TotpCodeField } from "@/components/auth/totp-code-field";
import { PageHeader } from "@/components/data/page-header";
import { FormField } from "@/components/form/form-field";
import { Spinner } from "@/components/spinner";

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

describe("FormField", () => {
  it("translates a validation key", () => {
    render(
      <FormField label="Username" htmlFor="username" error="usernameTooShort">
        <input id="username" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "At least 3 characters",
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
        error="currencyRequired"
        hint="Any name"
      >
        <input id="name" />
      </FormField>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Choose a currency");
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
