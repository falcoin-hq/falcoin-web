import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import StartRoute from "@/app/(app)/start/page";

vi.mock("@/features/auth/components/sign-up-funnel", () => ({
  SignUpFunnel: () => <p>SignUpFunnel</p>,
}));

describe("the sign-up route", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<StartRoute />);

    expect(screen.getByText("SignUpFunnel")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
