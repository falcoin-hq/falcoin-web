import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GoogleIcon } from "@/features/auth/components/google-icon";

describe("GoogleIcon", () => {
  it("is decorative", () => {
    const { container } = render(<GoogleIcon className="size-4" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden");
  });
});
