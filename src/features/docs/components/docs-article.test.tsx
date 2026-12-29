import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DocsArticle } from "@/features/docs/components/docs-article";
import type { DocsPage } from "@/features/docs/lib/docs-route";

vi.mock("@/features/docs/lib/source", () => ({ source: {} }));
vi.mock("fumadocs-ui/mdx", () => ({
  default: {},
  createRelativeLink: () =>
    function RelativeLink() {
      return null;
    },
}));
vi.mock("fumadocs-ui/layouts/docs/page", () => ({
  DocsPage: ({ children }: { children: React.ReactNode }) => (
    <article>{children}</article>
  ),
  DocsTitle: ({ children }: { children: React.ReactNode }) => (
    <h1>{children}</h1>
  ),
  DocsDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
  DocsBody: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const page = {
  data: {
    title: "Security center",
    description: "What Falcoin protects.",
    load: async () => ({
      body: () => <p>The body of the page.</p>,
      toc: [],
    }),
  },
} as unknown as DocsPage;

describe("a page of the documentation", () => {
  it("shows its title, its description and its text", async () => {
    render(await DocsArticle({ page }));

    expect(
      screen.getByRole("heading", { name: "Security center" }),
    ).toBeInTheDocument();
    expect(screen.getByText("What Falcoin protects.")).toBeInTheDocument();
    expect(screen.getByText("The body of the page.")).toBeInTheDocument();
  });
});
