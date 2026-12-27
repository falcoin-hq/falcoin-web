import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it } from "vitest";

import { FormField } from "@/components/form/form-field";
import type { Locale } from "@/i18n/locales";
import { frMessage, IntlWrapper } from "@/test/intl";

function renderWithIntl(ui: React.ReactElement, locale: Locale): void {
  render(<IntlWrapper locale={locale}>{ui}</IntlWrapper>);
}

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

  it("translates the validation key in French", () => {
    renderWithIntl(
      <FormField label="Nom" htmlFor="name" error="usernameTooShort">
        <input id="name" />
      </FormField>,
      "fr",
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      frMessage("validation.usernameTooShort"),
    );
  });
});
