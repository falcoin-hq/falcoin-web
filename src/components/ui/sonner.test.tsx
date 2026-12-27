import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the toaster", () => {
  it("shows the toasts the app raises, with their description", async () => {
    render(<Toaster position="bottom-right" />);

    act(() => {
      toast.error("Could not save", { description: "Try again." });
    });

    expect(await screen.findByText("Could not save")).toBeInTheDocument();
    expect(screen.getByText("Try again.")).toBeInTheDocument();
  });
});
