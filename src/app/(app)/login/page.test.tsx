import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LoginRoute from "@/app/(app)/login/page";

vi.mock("@/features/auth/components/login-page", () => ({
  LoginPage: () => <p>LoginPage</p>,
}));

describe("the login route", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<LoginRoute />);

    expect(screen.getByText("LoginPage")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
