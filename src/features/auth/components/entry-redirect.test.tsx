import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EntryRedirect } from "@/features/auth/components/entry-redirect";
import { HOME_PATH } from "@/lib/paths";
import { router } from "@/test/navigation";
import { renderWithAuth } from "@/test/render";

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);

const signedOut = { session: null, user: null, profile: null, role: null };

describe("the entry page", () => {
  it("sends a signed-in visitor home", () => {
    renderWithAuth(<EntryRedirect />);

    expect(router.replace).toHaveBeenCalledWith(HOME_PATH);
  });

  it("sends anyone else to the public page in their language", () => {
    renderWithAuth(<EntryRedirect />, signedOut, "fr");

    expect(router.replace).toHaveBeenCalledWith("/fr/");
  });

  it("waits for the session before deciding", () => {
    renderWithAuth(<EntryRedirect />, { ...signedOut, isLoading: true });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });
});
