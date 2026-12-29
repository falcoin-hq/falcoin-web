import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DocsShell } from "@/features/docs/components/docs-shell";
import { frMessage } from "@/test/intl";
import { pathname } from "@/test/navigation";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);
vi.mock("@/features/docs/lib/source", () => ({
  source: {
    getPageTree: (locale: string) => ({
      name: "Docs",
      children: [
        {
          type: "page",
          name: locale === "fr" ? "Centre de securite" : "Security center",
          url: `/${locale}/docs/security`,
        },
      ],
    }),
  },
}));
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  },
);

vi.stubGlobal("matchMedia", (query: string) => ({
  matches: false,
  media: query,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}));

describe("the frame of the documentation", () => {
  it("links back to the public home and to the app, lists the pages, and remembers the language", async () => {
    pathname.current = "/fr/docs/security/";
    render(await DocsShell({ locale: "fr", children: <p>page</p> }));

    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Falcoin" })[0]).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/fr\/?$/),
    );
    expect(
      screen.getAllByRole("link", { name: frMessage("docs.openApp") })[0],
    ).toHaveAttribute("href", expect.stringMatching(/^\/home\/?$/));
    expect(
      screen.getAllByRole("link", { name: "Centre de securite" })[0],
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/fr\/docs\/security\/?$/),
    );
    expect(window.localStorage.getItem("app.locale")).toBe("fr");
  });

  it("speaks the language of the page", async () => {
    render(await DocsShell({ locale: "en", children: null }));

    expect(
      screen.getAllByRole("button", { name: "Open search" })[0],
    ).toBeInTheDocument();
  });
});
