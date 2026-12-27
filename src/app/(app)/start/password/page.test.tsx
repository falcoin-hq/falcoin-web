import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ChoosePasswordRoute from "@/app/(app)/start/password/page";

vi.mock("@/features/auth/components/choose-password-page", () => ({
  ChoosePasswordPage: () => <p>ChoosePasswordPage</p>,
}));

describe("the password route", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<ChoosePasswordRoute />);

    expect(screen.getByText("ChoosePasswordPage")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
