import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LocalEnvironmentOutline } from "@/components/layout/local-environment-outline";

vi.mock("@/lib/environment", () => ({
  isLocalEnvironment: () => isLocal,
}));

let isLocal = false;

afterEach(() => {
  isLocal = false;
});

describe("the local environment outline", () => {
  it("frames the viewport when the app runs on a dev machine", () => {
    isLocal = true;
    render(<LocalEnvironmentOutline />);

    expect(screen.getByTestId("local-environment-outline")).toBeInTheDocument();
  });

  it("stays away from any real environment", () => {
    isLocal = false;
    render(<LocalEnvironmentOutline />);

    expect(
      screen.queryByTestId("local-environment-outline"),
    ).not.toBeInTheDocument();
  });

  it("never intercepts a click, being purely decorative", () => {
    isLocal = true;
    render(<LocalEnvironmentOutline />);

    const outline = screen.getByTestId("local-environment-outline");
    expect(outline).toHaveClass("pointer-events-none");
    expect(outline).toHaveAttribute("aria-hidden", "true");
  });

  it("stays hidden in the prerendered HTML, which knows no hostname", () => {
    isLocal = true;
    expect(renderToString(<LocalEnvironmentOutline />)).toBe("");
  });
});
