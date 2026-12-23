"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { CurrencyPicker } from "@/components/form/currency-picker";
import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToastError } from "@/i18n/use-error-messages";
import type { Currency } from "@/lib/queries";
import { profilesRepository } from "@/lib/repositories";
import { preferencesSchema, type PreferencesFormValues } from "@/lib/schemas";

export function PreferencesCard({
  userId,
  baseCurrency,
  currencies,
  onSaved,
}: {
  userId: string;
  baseCurrency: number;
  currencies: Currency[];
  onSaved: () => void;
}) {
  const t = useTranslations("preferences");
  const toastError = useToastError();
  const fiat = React.useMemo(
    () =>
      currencies.filter(
        (currency) =>
          currency.kind === "fiat" &&
          (!currency.delisted_at || currency.id === baseCurrency),
      ),
    [currencies, baseCurrency],
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: { base_currency_id: String(baseCurrency) },
  });

  React.useEffect(() => {
    reset({ base_currency_id: String(baseCurrency) });
  }, [baseCurrency, reset]);

  async function onSubmit(values: PreferencesFormValues) {
    try {
      const chosen = Number(values.base_currency_id);
      await profilesRepository.setBaseCurrency(userId, chosen);
      const name = fiat.find((currency) => currency.id === chosen)?.key;
      toast.success(name ? t("saved", { currency: name }) : t("savedPlain"));
      onSaved();
    } catch (error) {
      toastError("savePreferences", error);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="preferences-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <FormField
            label={t("currency")}
            htmlFor="base-currency"
            error={errors.base_currency_id?.message}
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
                  currencies={fiat}
                  invalid={Boolean(errors.base_currency_id)}
                />
              )}
            />
          </FormField>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          type="submit"
          form="preferences-form"
          disabled={isSubmitting || !isDirty}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("save")}
        </Button>
      </CardFooter>
    </Card>
  );
}
