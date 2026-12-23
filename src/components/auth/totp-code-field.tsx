"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { FormField } from "@/components/form/form-field";
import { Input } from "@/components/ui/input";

export function TotpCodeField({
  id = "totp-code",
  label,
  hint,
  error,
  value,
  onChange,
  autoFocus,
}: {
  id?: string;
  label?: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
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
          onChange(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
        inputMode="numeric"
        autoComplete="one-time-code"
        spellCheck={false}
        autoCapitalize="off"
        maxLength={6}
        placeholder="000000"
        aria-invalid={Boolean(error)}
        autoFocus={autoFocus}
        className="text-center font-mono text-lg tracking-[0.4em]"
      />
    </FormField>
  );
}
