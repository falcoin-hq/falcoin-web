import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LandingPage } from "@/features/public/components/landing-page";
import { frMessage } from "@/test/intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);

describe("the landing page", () => {
  it("leads to the funnel, the login and the policies", async () => {
    render(await LandingPage({ locale: "en" }));

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/start\/?$/));
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/login\/?$/),
    );
    expect(
      screen.getByRole("link", { name: "How Falcoin protects you" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/en\/docs\/security\/?$/),
    );
    expect(
      screen.getByRole("link", { name: "Privacy policy" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/en\/docs\/privacy\/?$/),
    );
  });

  it("speaks French under /fr/", async () => {
    render(await LandingPage({ locale: "fr" }));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: frMessage("public.landing.title"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: frMessage("public.landing.privacyLink"),
      }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/fr\/docs\/privacy\/?$/),
    );
  });
});
