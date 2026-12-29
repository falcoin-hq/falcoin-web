import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DocsRouteLayout from "@/app/[locale]/docs/layout";
import { serverIntlModule } from "@/test/server-intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/features/docs/components/docs-shell", () => ({
  DocsShell: ({
    locale,
    children,
  }: {
    locale: string;
    children: React.ReactNode;
  }) => <main aria-label={`docs ${locale}`}>{children}</main>,
}));

const params = (locale: string) => Promise.resolve({ locale });

describe("the documentation layout", () => {
  it("frames the pages in the documentation of their language", async () => {
    render(
      await DocsRouteLayout({ children: <p>page</p>, params: params("fr") }),
    );

    expect(screen.getByRole("main", { name: "docs fr" })).toHaveTextContent(
      "page",
    );
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("fr");
  });

  it("refuses a language that is not offered", async () => {
    await expect(
      DocsRouteLayout({ children: null, params: params("de") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
