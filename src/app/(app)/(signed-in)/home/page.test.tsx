import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/(app)/(signed-in)/home/page";
import { renderWithAuth } from "@/test/render";
import { frMessage } from "@/test/intl";

describe("the home page", () => {
  it("welcomes the account by its username and describes it", () => {
    renderWithAuth(<HomePage />);

    expect(
      screen.getByRole("heading", { name: "Welcome, WittyFalcon4821" }),
    ).toBeInTheDocument();
    expect(screen.getByText("ada@example.test")).toBeInTheDocument();
    expect(screen.getByText(/Sep 26, 2026/)).toBeInTheDocument();
    expect(screen.queryByText("Member")).not.toBeInTheDocument();
  });

  it("points at the accounts and the settings", () => {
    renderWithAuth(<HomePage />);

    expect(
      screen.getByRole("link", { name: "accounts" }).getAttribute("href"),
    ).toMatch(/^\/accounts\/?$/);
    expect(
      screen.getByRole("link", { name: "settings" }).getAttribute("href"),
    ).toMatch(/^\/settings\/?$/);
  });

  it("speaks French when the language is French", () => {
    renderWithAuth(<HomePage />, {}, "fr");

    expect(
      screen.getByRole("heading", {
        name: frMessage("home.welcome").replace("{name}", "WittyFalcon4821"),
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Sep 26, 2026/)).not.toBeInTheDocument();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });

  it("shows dashes until the profile is known", () => {
    renderWithAuth(<HomePage />, { profile: null, role: null, user: null });

    expect(
      screen.getByRole("heading", { name: "Welcome," }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(3);
  });
});
