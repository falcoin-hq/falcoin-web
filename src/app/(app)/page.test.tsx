import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import EntryPage, { HOME_PATH, landingPath } from "@/app/(app)/page";
import { router } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

const signedOut = { session: null, user: null, profile: null, role: null };

describe("the entry page", () => {
  it("sends a signed-in visitor home", () => {
    renderWithAuth(<EntryPage />);

    expect(router.replace).toHaveBeenCalledWith(HOME_PATH);
  });

  it("sends anyone else to the public page in their language", () => {
    renderWithAuth(<EntryPage />, signedOut, "fr");

    expect(router.replace).toHaveBeenCalledWith("/fr/");
  });

  it("waits for the session before deciding", () => {
    renderWithAuth(<EntryPage />, { ...signedOut, loading: true });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("builds the public path of a language", () => {
    expect(landingPath("en")).toBe("/en/");
  });
});
