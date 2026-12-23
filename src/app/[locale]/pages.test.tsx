import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LandingPage, {
  generateMetadata as landingMetadata,
} from "@/app/[locale]/page";
import PrivacyPage, {
  generateMetadata as privacyMetadata,
} from "@/app/[locale]/privacy/page";
import SecurityPage, {
  generateMetadata as securityMetadata,
} from "@/app/[locale]/security/page";
import PublicRootLayout, { generateStaticParams } from "@/app/[locale]/layout";
import { PublicShell } from "@/components/public/public-shell";
import { frMessage } from "@/test/intl";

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
  }) => <div data-lang={lang}>{children}</div>,
}));

const params = (locale: string) => Promise.resolve({ locale });

describe("the public pages", () => {
  it("are built once per language", () => {
    expect(generateStaticParams()).toEqual([
      { locale: "en" },
      { locale: "fr" },
    ]);
  });

  it("lead from the landing page to the funnel, the login and the policies", async () => {
    render(await LandingPage({ params: params("en") }));

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(
      screen
        .getByRole("link", { name: "Create an account" })
        .getAttribute("href"),
    ).toMatch(/^\/start\/?$/);
    expect(
      screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
    ).toMatch(/^\/login\/?$/);
    expect(
      screen
        .getByRole("link", { name: "How Falcoin protects you" })
        .getAttribute("href"),
    ).toMatch(/^\/en\/security\/?$/);
    expect(
      screen.getByRole("link", { name: "Privacy policy" }).getAttribute("href"),
    ).toMatch(/^\/en\/privacy\/?$/);
  });

  it("render the security center and the privacy policy from their documents", async () => {
    const { unmount } = render(await SecurityPage({ params: params("fr") }));
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: frMessage("public.shell.security"),
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    unmount();

    render(await PrivacyPage({ params: params("en") }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Privacy policy" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Draft, pending legal review/)).toBeInTheDocument();
  });

  it("name each page and point to it in both languages", async () => {
    const landing = await landingMetadata({ params: params("fr") });
    expect(landing.alternates).toEqual({
      canonical: "/fr/",
      languages: { en: "/en/", fr: "/fr/", "x-default": "/" },
    });

    const security = await securityMetadata({ params: params("en") });
    expect(security.title).toBe("Security center · Falcoin");
    expect(security.alternates.languages.fr).toBe("/fr/security/");

    const privacy = await privacyMetadata({ params: params("fr") });
    expect(privacy.title).toBe(frMessage("public.privacy.metaTitle"));
  });

  it("refuse a language that is not offered", async () => {
    await expect(LandingPage({ params: params("de") })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    await expect(
      PublicRootLayout({ children: null, params: params("de") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("wrap a page with its language", async () => {
    const layout = await PublicRootLayout({
      children: <p>page</p>,
      params: params("fr"),
    });

    expect(layout.props.lang).toBe("fr");
  });

  it("frame a page with its links and the language switch", async () => {
    render(await PublicShell({ locale: "fr", children: <p>page</p> }));

    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute(
      "href",
      "/en/",
    );
    expect(
      screen.getByRole("link", { name: frMessage("language.fr") }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen
        .getByRole("link", { name: frMessage("public.shell.privacy") })
        .getAttribute("href"),
    ).toMatch(/^\/fr\/privacy\/?$/);
    expect(window.localStorage.getItem("app.locale")).toBe("fr");
  });
});
