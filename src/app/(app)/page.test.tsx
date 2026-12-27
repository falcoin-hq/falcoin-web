import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import EntryPage from "@/app/(app)/page";

vi.mock("@/features/auth/components/entry-redirect", () => ({
  EntryRedirect: () => <p>EntryRedirect</p>,
}));

describe("the entry point", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<EntryPage />);

    expect(screen.getByText("EntryRedirect")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
