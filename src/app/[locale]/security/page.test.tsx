import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SecurityRoute, { generateMetadata } from "@/app/[locale]/security/page";
import { serverIntlModule } from "@/test/server-intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("@/features/public/components/public-document", () => ({
  PublicDocument: ({ locale, doc }: { locale: string; doc: string }) => (
    <p>
      {doc} in {locale}
    </p>
  ),
}));

const params = Promise.resolve({ locale: "fr" });

describe("the security route", () => {
  it("renders its document in the language of the route", async () => {
    render(await SecurityRoute({ params }));

    expect(screen.getByText("security in fr")).toBeInTheDocument();
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("fr");
  });

  it("names the page", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ locale: "en" }),
    });

    expect(metadata.title).toBe("Security center · Falcoin");
  });
});
