import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";

import SignedInLayout from "@/app/(app)/(signed-in)/layout";

type ChildrenProps = { children: React.ReactNode };

vi.mock("@/features/auth/components/require-auth", () => ({
  RequireAuth: ({ children }: ChildrenProps) => (
    <section aria-label="guard">{children}</section>
  ),
}));
vi.mock("@/features/settings/components/offer-two-factor", () => ({
  OfferTwoFactor: () => <p>two-factor offer</p>,
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: ChildrenProps) => <main>{children}</main>,
}));

describe("the signed-in layout", () => {
  it("guards the pages, offers two-factor, and frames them in the shell", () => {
    render(
      <SignedInLayout>
        <p>page</p>
      </SignedInLayout>,
    );

    const guard = screen.getByRole("region", { name: "guard" });
    expect(guard).toHaveTextContent("two-factor offer");
    expect(guard).toContainElement(screen.getByRole("main"));
    expect(screen.getByRole("main")).toHaveTextContent("page");
  });
});
