import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";

import LocaleRootLayout, { generateStaticParams } from "@/app/[locale]/layout";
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
vi.mock("@/components/layout/document", () => ({
  Document: ({
    lang,
    children,
  }: {
    lang: string;
    children: React.ReactNode;
  }) => (
    <div data-testid="document" lang={lang}>
      {children}
    </div>
  ),
}));
const params = (locale: string): Promise<{ locale: string }> =>
  Promise.resolve({ locale });

describe("the root layout of each language", () => {
  it("is built once per language", () => {
    expect(generateStaticParams()).toEqual([
      { locale: "en" },
      { locale: "fr" },
    ]);
  });

  it("wraps a page in the document of its language", async () => {
    render(
      await LocaleRootLayout({ children: <p>page</p>, params: params("fr") }),
    );

    expect(screen.getByTestId("document")).toHaveAttribute("lang", "fr");
    expect(screen.getByTestId("document")).toHaveTextContent("page");
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("fr");
  });

  it("refuses a language that is not offered", async () => {
    await expect(
      LocaleRootLayout({ children: null, params: params("de") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
