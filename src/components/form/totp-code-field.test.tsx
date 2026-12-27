import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TotpCodeField } from "@/components/form/totp-code-field";

describe("TotpCodeField", () => {
  it("keeps six digits and nothing else", async () => {
    const onChange = vi.fn();
    render(<TotpCodeField value="" onChange={onChange} error={null} />);

    fireEvent.change(screen.getByLabelText("Six-digit code"), {
      target: { value: "1a2 3-45678" },
    });

    expect(onChange).toHaveBeenLastCalledWith("123456");
  });

  it("flags itself invalid and shows the reason", () => {
    render(
      <TotpCodeField
        id="code"
        label="Code"
        value="12"
        onChange={vi.fn()}
        error="That code was not accepted."
      />,
    );

    expect(screen.getByLabelText("Code")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That code was not accepted.",
    );
  });
});
