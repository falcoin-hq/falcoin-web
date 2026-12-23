import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppShell } from "@/components/layout/app-shell";
import { profile } from "@/test/fixtures";
import { pathname } from "@/test/navigation";
import { renderWithAuth, session, setLocale } from "@/test/render";
import { frMessage } from "@/test/intl";

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

const sidebar = (name = "Main") =>
  screen.getAllByRole("navigation", { name })[1];

describe("the app shell", () => {
  it("offers a member their own pages and nothing else", () => {
    renderWithAuth(<AppShell>content</AppShell>);

    expect(
      within(sidebar())
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Home", "Accounts", "Addresses", "Transactions"]);
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("speaks French when the language is French", () => {
    renderWithAuth(<AppShell>content</AppShell>, {}, "fr");

    expect(
      within(sidebar(frMessage("layout.mainNavigation")))
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(
      ["home", "accounts", "addresses", "transactions"].map((key) =>
        frMessage(`layout.nav.${key}`),
      ),
    );
  });

  it("marks the page being shown", () => {
    pathname.current = "/accounts/view";
    renderWithAuth(<AppShell>content</AppShell>);

    expect(
      within(sidebar()).getByRole("link", { name: "Accounts" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(sidebar()).getByRole("link", { name: "Home" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("names the account by its username and its role", () => {
    renderWithAuth(<AppShell>content</AppShell>);

    const menu = screen.getByRole("button", { name: "Account menu" });
    expect(menu).toHaveTextContent("WittyFalcon4821");
    expect(menu).toHaveTextContent("Member");
  });

  it("falls back on the email, then on a generic name, before the profile loads", () => {
    const { unmount } = renderWithAuth(<AppShell>content</AppShell>, {
      profile: null,
      role: null,
    });
    expect(
      screen.getByRole("button", { name: "Account menu" }),
    ).toHaveTextContent(/^ada@example\.test$/);
    unmount();

    renderWithAuth(<AppShell>content</AppShell>, {
      profile: null,
      role: null,
      session: null,
      user: null,
    });
    expect(
      screen.getByRole("button", { name: "Account menu" }),
    ).toHaveTextContent(/^Account$/);
  });

  it("opens the settings and signs out from the account menu", async () => {
    const { auth } = renderWithAuth(<AppShell>content</AppShell>, {
      profile: profile({ username: "Ada" }),
      session: session(),
    });

    await userEvent.click(screen.getByRole("button", { name: "Account menu" }));
    expect(
      (await screen.findByRole("menuitem", { name: "Settings" })).getAttribute(
        "href",
      ),
    ).toMatch(/^\/settings\/?$/);

    await userEvent.click(screen.getByRole("button", { name: "Français" }));
    expect(setLocale).toHaveBeenCalledWith("fr");

    await userEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });
});
