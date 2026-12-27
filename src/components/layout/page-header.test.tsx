import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "@/components/layout/page-header";

describe("PageHeader", () => {
  it("shows the title and the description", () => {
    render(<PageHeader title="Settings" description="Your account." />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Your account.")).toBeInTheDocument();
  });

  it("renders only the title when that is all there is", () => {
    const { container } = render(<PageHeader title="Settings" />);
    expect(container.querySelectorAll("p")).toHaveLength(0);
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});
