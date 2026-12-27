import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NewVersionBanner } from "@/components/layout/new-version-banner";

let isAvailable = false;

vi.mock("@/hooks/use-new-version", () => ({
  useNewVersion: () => isAvailable,
}));

afterEach(() => {
  isAvailable = false;
  vi.unstubAllGlobals();
});

describe("the new version banner", () => {
  it("stays out of the way while the build is current", () => {
    const { container } = render(<NewVersionBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("offers to reload once a new build is out", async () => {
    isAvailable = true;
    const reload = vi.fn();
    const location = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...location, reload },
    });

    try {
      render(<NewVersionBanner />);
      expect(screen.getByRole("alert")).toHaveTextContent(
        "A new version of the app is available.",
      );

      await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: location,
      });
    }
  });
});
