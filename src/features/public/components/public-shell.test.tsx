import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PublicShell } from "@/features/public/components/public-shell";
import { frMessage } from "@/test/intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);

describe("the public shell", () => {
  it("frames a page with its links and the language switch, and remembers the language", async () => {
    render(await PublicShell({ locale: "fr", children: <p>page</p> }));

    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/en\/?$/),
    );
    expect(screen.getByRole("link", { name: "English" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(
      screen.getByRole("link", { name: frMessage("language.fr") }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: frMessage("public.shell.privacy") }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/fr\/docs\/privacy\/?$/),
    );
    expect(
      screen.getByRole("link", { name: frMessage("public.shell.signIn") }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/login\/?$/));
    expect(window.localStorage.getItem("app.locale")).toBe("fr");
  });

  it("speaks English under /en/", async () => {
    render(await PublicShell({ locale: "en", children: null }));

    expect(
      screen.getByRole("navigation", { name: "Languages" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Security center" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/en\/docs\/security\/?$/),
    );
  });

  it("links to the source code of the deployed commit", async () => {
    vi.stubEnv(
      "WORKERS_CI_COMMIT_SHA",
      "0123456789abcdef0123456789abcdef01234567",
    );
    render(await PublicShell({ locale: "fr", children: null }));
    vi.unstubAllEnvs();

    expect(
      screen.getByRole("link", { name: frMessage("public.shell.sourceCode") }),
    ).toHaveAttribute(
      "href",
      "https://github.com/falcoin-hq/falcoin-web/tree/0123456789abcdef0123456789abcdef01234567",
    );
  });
});
