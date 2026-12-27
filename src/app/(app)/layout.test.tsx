import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";

import AppRootLayout, { metadata } from "@/app/(app)/layout";

type ChildrenProps = { children: React.ReactNode };

vi.mock("@/components/layout/document", () => ({
  Document: ({ lang, children }: ChildrenProps & { lang: string }) => (
    <div data-testid="document" lang={lang}>
      {children}
    </div>
  ),
}));
vi.mock("@/features/auth/components/auth-provider", () => ({
  AuthProvider: ({ children }: ChildrenProps) => (
    <section aria-label="auth">{children}</section>
  ),
}));
vi.mock("@/i18n/locale-provider", () => ({
  LocaleProvider: ({ children }: ChildrenProps) => (
    <section aria-label="locale">{children}</section>
  ),
}));
vi.mock("@/features/auth/components/auth-failure-toasts", () => ({
  AuthFailureToasts: () => <p>failure toasts</p>,
}));
vi.mock("@/components/layout/new-version-banner", () => ({
  NewVersionBanner: () => <p>version banner</p>,
}));

describe("the app root layout", () => {
  it("wraps every app page in the session and the language, under one URL", () => {
    render(
      <AppRootLayout>
        <p>page</p>
      </AppRootLayout>,
    );

    expect(screen.getByTestId("document")).toHaveAttribute("lang", "en");
    const locale = screen.getByRole("region", { name: "locale" });
    expect(screen.getByRole("region", { name: "auth" })).toContainElement(
      locale,
    );
    expect(locale).toHaveTextContent("failure toastsversion bannerpage");
  });

  it("keeps the app pages out of search engines", () => {
    expect(metadata).toEqual({
      title: "Falcoin",
      robots: { index: false, follow: false },
    });
  });
});
