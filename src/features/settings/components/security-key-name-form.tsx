"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";
import type { UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";
import type { SecurityKeyFormValues } from "@/features/settings/lib/schemas";

export type SecurityKeyNameFormProps = {
  register: UseFormRegister<SecurityKeyFormValues>;
  error: string | undefined;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
};

export function SecurityKeyNameForm({
  register,
  error,
  onSubmit,
}: SecurityKeyNameFormProps): React.JSX.Element {
  const t = useTranslations("securityKey");

  return (
    <form id="security-key-form" onSubmit={onSubmit} noValidate>
      <FormField
        label={t("name")}
        htmlFor="security-key-name"
        error={error}
        hint={t("nameHint")}
      >
        <Input
          id="security-key-name"
          autoComplete="off"
          maxLength={60}
          aria-invalid={Boolean(error)}
          {...register("name")}
        />
      </FormField>
    </form>
  );
}
