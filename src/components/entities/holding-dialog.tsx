"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import { CurrencyPicker } from "@/components/form/currency-picker";
import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { currencyKindFor } from "@/lib/accounts";
import { useToastError } from "@/i18n/use-error-messages";
import { isAccountType } from "@/lib/accounts";
import type { Account, Currency, Holding } from "@/lib/queries";
import { holdingsRepository } from "@/lib/repositories";
import { holdingSchema, type HoldingFormValues } from "@/lib/schemas";

export function HoldingDialog({
  userId,
  account,
  currencies,
  holding,
  onSaved,
  triggerContent,
  triggerProps,
}: {
  userId: string;
  account: Account;
  currencies: Currency[];
  holding?: Holding;
  onSaved: () => void;
  triggerContent: React.ReactNode;
  triggerProps?: React.ComponentProps<typeof Button>;
}) {
  const t = useTranslations("holdingDialog");
  const toastError = useToastError();
  const [open, setOpen] = React.useState(false);
  const amountKind = isAccountType(account.type) ? account.type : "other";
  const kind = currencyKindFor(account.type);
  const requiresName = account.type === "other";

  const offered = React.useMemo(
    () => currencies.filter((currency) => currency.kind === kind),
    [currencies, kind],
  );

  const schema = React.useMemo(
    () =>
      holdingSchema({
        requiresName,
        decimalsOf: (id) =>
          currencies.find((currency) => String(currency.id) === id)?.decimals ??
          2,
      }),
    [currencies, requiresName],
  );

  const initial = React.useMemo<HoldingFormValues>(
    () =>
      holding
        ? {
            name: holding.name ?? "",
            currency_id: String(holding.currency_id),
            amount: String(holding.amount),
            is_liquid: holding.is_liquid,
          }
        : {
            name: "",
            currency_id:
              kind === "fiat"
                ? String(
                    currencies.find((currency) => currency.key === "EUR")?.id ??
                      "",
                  )
                : "",
            amount: "",
            is_liquid: true,
          },
    [holding, kind, currencies],
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HoldingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  });

  React.useEffect(() => {
    if (open) reset(initial);
  }, [open, initial, reset]);

  async function onSubmit(values: HoldingFormValues) {
    try {
      if (holding) {
        await holdingsRepository.update(holding.id, values);
        toast.success(t("updated"));
      } else {
        await holdingsRepository.create(userId, account.id, values);
        toast.success(t("added"));
      }
      setOpen(false);
      onSaved();
    } catch (error) {
      toastError(holding ? "saveAsset" : "addAsset", error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...triggerProps} />}>
        {triggerContent}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{holding ? t("editTitle") : t("addTitle")}</DialogTitle>
          <DialogDescription>
            {t("inAccount", { account: account.name })}
          </DialogDescription>
        </DialogHeader>

        <form
          id="holding-form"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <FormField
            label={requiresName ? t("whatItIs") : t("label")}
            htmlFor="holding-name"
            error={errors.name?.message}
            hint={requiresName ? t("whatItIsHint") : t("labelHint")}
          >
            <Input
              id="holding-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <FormField
              label={t(`amount.${amountKind}.label`)}
              htmlFor="holding-amount"
              error={errors.amount?.message}
              hint={t(`amount.${amountKind}.hint`)}
            >
              <Input
                id="holding-amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                aria-invalid={Boolean(errors.amount)}
                {...register("amount")}
              />
            </FormField>

            <FormField
              label={t("currency")}
              htmlFor="holding-currency"
              error={errors.currency_id?.message}
            >
              <Controller
                control={control}
                name="currency_id"
                render={({ field }) => (
                  <CurrencyPicker
                    id="holding-currency"
                    value={field.value}
                    onChange={field.onChange}
                    currencies={offered}
                    invalid={Boolean(errors.currency_id)}
                  />
                )}
              />
            </FormField>
          </div>

          <div className="flex items-start gap-2">
            <input
              id="holding-liquid"
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              aria-describedby="holding-liquid-hint"
              {...register("is_liquid")}
            />
            <div className="space-y-0.5">
              <Label htmlFor="holding-liquid" className="text-sm font-normal">
                {t("liquid")}
              </Label>
              <p
                id="holding-liquid-hint"
                className="text-xs text-muted-foreground"
              >
                {t("liquidHint")}
              </p>
            </div>
          </div>
        </form>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button type="submit" form="holding-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {holding ? t("save") : t("add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
