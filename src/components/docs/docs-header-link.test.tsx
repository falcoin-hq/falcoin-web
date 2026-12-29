import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DocsHeaderLink } from "@/components/docs/docs-header-link";
import { frMessage } from "@/test/intl";
import { pathname } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

describe("the documentation link of the header", () => {
  it("opens the page explaining the current screen, in a new tab", () => {
    pathname.current = "/settings/";
    renderWithAuth(<DocsHeaderLink />);

    const link = screen.getByRole("link", { name: "Documentation" });
    expect(link).toHaveAttribute("href", "/en/docs/security/");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("speaks the reader's language", () => {
    pathname.current = "/login/";
    renderWithAuth(<DocsHeaderLink />, {}, "fr");

    expect(
      screen.getByRole("link", { name: frMessage("docsLinks.documentation") }),
    ).toHaveAttribute("href", "/fr/docs/security/#choosing-how-to-sign-in");
  });
});
