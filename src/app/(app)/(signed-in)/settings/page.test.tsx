import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SettingsRoute from "@/app/(app)/(signed-in)/settings/page";

vi.mock("@/features/settings/components/settings-page", () => ({
  SettingsPage: () => <p>SettingsPage</p>,
}));

describe("the settings route", () => {
  it("renders its feature component and nothing else", () => {
    const { container } = render(<SettingsRoute />);

    expect(screen.getByText("SettingsPage")).toBeInTheDocument();
    expect(container.childElementCount).toBe(1);
  });
});
