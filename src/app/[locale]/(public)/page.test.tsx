import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LandingRoute, { generateMetadata } from "@/app/[locale]/(public)/page";
import { generateLandingMetadata } from "@/i18n/public-page";
import { serverIntlModule } from "@/test/server-intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("@/features/public/components/landing-page", () => ({
  LandingPage: ({ locale }: { locale: string }) => <p>landing in {locale}</p>,
}));

describe("the landing route", () => {
  it("renders the landing page in the language of the route", async () => {
    render(await LandingRoute({ params: Promise.resolve({ locale: "en" }) }));

    expect(screen.getByText("landing in en")).toBeInTheDocument();
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("en");
  });

  it("takes its metadata from the public page helpers", () => {
    expect(generateMetadata).toBe(generateLandingMetadata);
  });
});
