import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import PublicLayout from "@/app/[locale]/(public)/layout";
import { serverIntlModule } from "@/test/server-intl";

vi.mock(
  "next-intl/server",
  async () => (await import("@/test/server-intl")).serverIntlModule,
);
vi.mock("@/features/public/components/public-shell", () => ({
  PublicShell: ({
    locale,
    children,
  }: {
    locale: string;
    children: React.ReactNode;
  }) => <main aria-label={`shell ${locale}`}>{children}</main>,
}));

describe("the layout of the public pages", () => {
  it("frames a page in the public shell of its language", async () => {
    render(
      await PublicLayout({
        children: <p>page</p>,
        params: Promise.resolve({ locale: "en" }),
      }),
    );

    expect(screen.getByRole("main", { name: "shell en" })).toHaveTextContent(
      "page",
    );
    expect(serverIntlModule.setRequestLocale).toHaveBeenCalledWith("en");
  });
});
