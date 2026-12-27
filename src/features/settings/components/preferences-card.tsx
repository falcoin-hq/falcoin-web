"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BaseCurrencyField } from "@/features/settings/components/base-currency-field";
import { useCurrencies } from "@/features/settings/hooks/use-currencies";
import { baseCurrencyChoices } from "@/features/settings/lib/currencies";
import { setBaseCurrency } from "@/features/settings/lib/repositories";
import {
  type PreferencesFormValues,
  preferencesSchema,
} from "@/features/settings/lib/schemas";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";

export type PreferencesCardProps = {
  userId: string;
  baseCurrencyId: number;
};

export function PreferencesCard({
  userId,
  baseCurrencyId,
}: PreferencesCardProps): React.JSX.Element {
  const t = useTranslations("preferences");
  const toastError = useToastError();
  const { refreshProfile } = useAuth();
  const currencies = useCurrencies();
  const choices = React.useMemo(
    () => baseCurrencyChoices(currencies.data ?? [], baseCurrencyId),
    [currencies.data, baseCurrencyId],
  );
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PreferencesFormValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: { base_currency_id: String(baseCurrencyId) },
  });

  React.useEffect(() => {
    reset({ base_currency_id: String(baseCurrencyId) });
  }, [baseCurrencyId, reset]);

  async function handleValid(values: PreferencesFormValues): Promise<void> {
    const chosen = Number(values.base_currency_id);
    try {
      await setBaseCurrency(userId, chosen);
    } catch (error) {
      toastError("savePreferences", error);
      return;
    }
    const name = choices.find((currency) => currency.id === chosen)?.key;
    toast.success(name ? t("saved", { currency: name }) : t("savedPlain"));
    refreshProfile();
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
          onSubmit={handleSubmit(handleValid)}
          noValidate
        >
          <BaseCurrencyField
            control={control}
            choices={choices}
            error={errors.base_currency_id?.message}
          />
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
