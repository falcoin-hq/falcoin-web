import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DocsRoutePage } from "@/features/docs/components/docs-route-page";
import { serverIntlModule } from "@/test/server-intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("@/features/docs/lib/docs-route", () => ({
  resolveDocsPage: async () => ({
    locale: "fr",
    page: { data: { title: "Centre de securite" } },
  }),
}));
vi.mock("@/features/docs/components/docs-article", () => ({
  DocsArticle: ({ page }: { page: { data: { title: string } } }) => (
    <h1>{page.data.title}</h1>
  ),
}));

describe("the route of a documentation page", () => {
  it("renders the page it names, in its language", async () => {
    render(
      await DocsRoutePage({
        params: Promise.resolve({ locale: "fr", slug: ["security"] }),
      }),
    );

    expect(
      screen.getByRole("heading", { name: "Centre de securite" }),
    ).toBeInTheDocument();
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("fr");
  });
});
