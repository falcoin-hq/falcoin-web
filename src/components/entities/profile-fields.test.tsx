import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import {
  ProfileFields,
  profileFormValues,
} from "@/components/entities/profile-fields";
import type { ProfileFormValues } from "@/lib/schemas";
import { profile } from "@/test/fixtures";

function Form({ error, idPrefix }: { error?: string; idPrefix?: string }) {
  const { register } = useForm<ProfileFormValues>({
    defaultValues: { username: "Ada" },
  });
  return (
    <ProfileFields
      register={register}
      errors={error ? { username: { type: "custom", message: error } } : {}}
      idPrefix={idPrefix}
    />
  );
}

describe("the profile fields", () => {
  it("start from the username, and nothing else", () => {
    expect(profileFormValues(profile())).toEqual({
      username: "WittyFalcon4821",
    });
  });

  it("offer the username alone", () => {
    render(<Form idPrefix="settings-" />);

    const field = screen.getByLabelText("Username");
    expect(field).toHaveAttribute("id", "settings-username");
    expect(field).toHaveValue("Ada");
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByText(/Must be unique/)).toBeInTheDocument();
  });

  it("flag an invalid username with the reason", () => {
    render(<Form error="usernameCharacters" />);

    expect(screen.getByLabelText("Username")).toHaveAttribute("id", "username");
    expect(screen.getByLabelText("Username")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Letters, digits and underscore only",
    );
  });
});
