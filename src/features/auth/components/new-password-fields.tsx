"use client";

import type * as React from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";
import type { NewPasswordFormValues } from "@/features/auth/lib/schemas";

export type NewPasswordFieldsProps = {
  idPrefix: string;
  labels: { password: string; confirmation: string; hint: string };
  register: UseFormRegister<NewPasswordFormValues>;
  errors: FieldErrors<NewPasswordFormValues>;
};

export function NewPasswordFields({
  idPrefix,
  labels,
  register,
  errors,
}: NewPasswordFieldsProps): React.JSX.Element {
  return (
    <>
      <FormField
        label={labels.password}
        htmlFor={`${idPrefix}-password`}
        error={errors.password?.message}
        hint={labels.hint}
      >
        <Input
          id={`${idPrefix}-password`}
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
      </FormField>

      <FormField
        label={labels.confirmation}
        htmlFor={`${idPrefix}-password-confirm`}
        error={errors.confirmation?.message}
      >
        <Input
          id={`${idPrefix}-password-confirm`}
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmation)}
          {...register("confirmation")}
        />
      </FormField>
    </>
  );
}
