import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomeRoute from "@/app/(app)/(signed-in)/home/page";

vi.mock("@/features/home/components/home-page", () => ({
  HomePage: () => <p>HomePage</p>,
}));

describe("the home route", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<HomeRoute />);

    expect(screen.getByText("HomePage")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
