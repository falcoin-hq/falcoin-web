import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DocsInfoLink } from "@/components/docs/docs-info-link";
import { frMessage } from "@/test/intl";
import { renderWithAuth } from "@/test/render";

describe("the information button", () => {
  it("opens the section explaining a topic, in a new tab", () => {
    renderWithAuth(<DocsInfoLink topic="twoFactor" />);

    const link = screen.getByRole("link", {
      name: "Learn more in the documentation",
    });
    expect(link).toHaveAttribute("href", "/en/docs/security/#recommendations");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("speaks the reader's language", () => {
    renderWithAuth(<DocsInfoLink topic="rights" />, {}, "fr");

    expect(
      screen.getByRole("link", { name: frMessage("docsLinks.learnMore") }),
    ).toHaveAttribute("href", "/fr/docs/privacy/#your-rights");
  });
});
