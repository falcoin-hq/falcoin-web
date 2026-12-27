import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PublicDocument } from "@/features/public/components/public-document";
import { frMessage } from "@/test/intl";

describe("a public document", () => {
  it("renders the security center from its Markdown, tables included", async () => {
    render(await PublicDocument({ locale: "fr", doc: "security" }));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: frMessage("public.shell.security"),
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("renders the privacy policy in English", async () => {
    render(await PublicDocument({ locale: "en", doc: "privacy" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy policy" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Draft, pending legal review/)).toBeInTheDocument();
  });
});
