import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProviderIcon } from "@/features/auth/components/provider-icon";

describe("ProviderIcon", () => {
  it("draws Google's mark for Google, a wallet for a wallet, a letter for email", () => {
    const { container, rerender } = render(<ProviderIcon method="google" />);
    expect(container.querySelectorAll("path")).toHaveLength(4);

    rerender(<ProviderIcon method="email" className="size-6" />);
    expect(container.querySelector("svg")).toHaveClass("lucide-mail", "size-6");

    rerender(<ProviderIcon method="web3" />);
    expect(container.querySelector("svg")).toHaveClass("lucide-wallet");
  });
});
