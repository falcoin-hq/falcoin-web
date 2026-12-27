"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";
import { type Control, Controller } from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { CurrencyPicker } from "@/features/settings/components/currency-picker";
import type { Currency } from "@/features/settings/lib/currencies";
import type { PreferencesFormValues } from "@/features/settings/lib/schemas";

export type BaseCurrencyFieldProps = {
  control: Control<PreferencesFormValues>;
  choices: Currency[];
  error: string | undefined;
};

export function BaseCurrencyField({
  control,
  choices,
  error,
}: BaseCurrencyFieldProps): React.JSX.Element {
  const t = useTranslations("preferences");

  return (
    <FormField
      label={t("currency")}
      htmlFor="base-currency"
      error={error}
      hint={t("currencyHint")}
    >
      <Controller
        control={control}
        name="base_currency_id"
        render={({ field }) => (
          <CurrencyPicker
            id="base-currency"
            value={field.value}
            onChange={field.onChange}
            currencies={choices}
            isInvalid={Boolean(error)}
          />
        )}
      />
    </FormField>
  );
}
