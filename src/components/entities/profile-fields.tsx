"use client";

import { useTranslations } from "next-intl";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";
import type { Profile } from "@/lib/queries";
import type { ProfileFormValues } from "@/lib/schemas";

export function profileFormValues(profile: Profile): ProfileFormValues {
  return { username: profile.username };
}

export function ProfileFields({
  register,
  errors,
  idPrefix = "",
}: {
  register: UseFormRegister<ProfileFormValues>;
  errors: FieldErrors<ProfileFormValues>;
  idPrefix?: string;
}) {
  const t = useTranslations("profile");
  const id = (name: string) => `${idPrefix}${name}`;

  return (
    <FormField
      label={t("username")}
      htmlFor={id("username")}
      error={errors.username?.message}
      hint={t("usernameHint")}
    >
      <Input
        id={id("username")}
        autoComplete="username"
        spellCheck={false}
        aria-invalid={Boolean(errors.username)}
        {...register("username")}
      />
    </FormField>
  );
}
