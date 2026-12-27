"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";

export type TotpCodeFieldProps = {
  id?: string;
  label?: string;
  hint?: string;
  error: string | null;
  value: string;
  onChange: (value: string) => void;
};

const CODE_LENGTH = 6;

export function TotpCodeField({
  id = "totp-code",
  label,
  hint,
  error,
  value,
  onChange,
}: TotpCodeFieldProps): React.JSX.Element {
  const t = useTranslations("twoFactor");

  return (
    <FormField
      label={label ?? t("codeLabel")}
      htmlFor={id}
      message={error}
      hint={hint}
    >
      <Input
        id={id}
        value={value}
        onChange={(event) =>
          onChange(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
        }
        inputMode="numeric"
        autoComplete="one-time-code"
        spellCheck={false}
        autoCapitalize="off"
        maxLength={CODE_LENGTH}
        placeholder="000000"
        aria-invalid={Boolean(error)}
        className="text-center font-mono text-lg tracking-[0.4em]"
      />
    </FormField>
  );
}
