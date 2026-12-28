"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";
import type { UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";
import type { PasskeyNameFormValues } from "@/features/settings/lib/schemas";

export type PasskeyNameFormProps = {
  register: UseFormRegister<PasskeyNameFormValues>;
  error: string | undefined;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
};

export function PasskeyNameForm({
  register,
  error,
  onSubmit,
}: PasskeyNameFormProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys.rename");

  return (
    <form id="passkey-name-form" onSubmit={onSubmit} noValidate>
      <FormField
        label={t("name")}
        htmlFor="passkey-name"
        error={error}
        hint={t("hint")}
      >
        <Input
          id="passkey-name"
          autoComplete="off"
          maxLength={60}
          aria-invalid={Boolean(error)}
          {...register("name")}
        />
      </FormField>
    </form>
  );
}
