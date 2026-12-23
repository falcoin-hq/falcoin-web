"use client";

import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  FormField,
  SelectControl,
  type SelectOption,
} from "@/components/form/form-field";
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
import { useAccountLabels } from "@/i18n/use-account-labels";
import { useToastError } from "@/i18n/use-error-messages";
import {
  ACCOUNT_TYPES,
  CRYPTO_SOURCES,
  isAccountType,
  isCryptoSource,
  type AccountType,
  type CryptoSource,
} from "@/lib/accounts";
import type { Account, AccountCatalog } from "@/lib/queries";
import { accountsRepository } from "@/lib/repositories";
import { accountSchema, type AccountFormValues } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const EMPTY_FORM: AccountFormValues = {
  type: "bank",
  source: "manual",
  name: "",
  exchange_code: "",
  network_code: "",
  address: "",
};

export function accountFormValues(account: Account): AccountFormValues {
  return {
    type: isAccountType(account.type) ? account.type : "other",
    source:
      account.source && isCryptoSource(account.source)
        ? account.source
        : "manual",
    name: account.name,
    exchange_code: account.exchange_code ?? "",
    network_code: account.network_code ?? "",
    address: account.addresses[0]?.address ?? "",
  };
}

export function AccountDialog({
  userId,
  catalog,
  account,
  onSaved,
  triggerContent,
  triggerProps,
}: {
  userId: string;
  catalog: AccountCatalog | null;
  account?: Account;
  onSaved: (id: string) => void;
  triggerContent: React.ReactNode;
  triggerProps?: React.ComponentProps<typeof Button>;
}) {
  const t = useTranslations("accountDialog");
  const labels = useAccountLabels();
  const toastError = useToastError();
  const [open, setOpen] = React.useState(false);
  const editing = Boolean(account);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: account ? accountFormValues(account) : EMPTY_FORM,
  });

  React.useEffect(() => {
    if (open) reset(account ? accountFormValues(account) : EMPTY_FORM);
  }, [open, account, reset]);

  const type = useWatch({ control, name: "type" });
  const source = useWatch({ control, name: "source" });

  const exchangeOptions = React.useMemo<SelectOption[]>(
    () =>
      (catalog?.exchanges ?? []).map((exchange) => ({
        value: exchange.code,
        label: exchange.name,
      })),
    [catalog],
  );

  const networkOptions = React.useMemo<SelectOption[]>(
    () =>
      (catalog?.networks ?? []).map((network) => ({
        value: network.code,
        label: `${network.name} (${
          catalog?.currencies.find(
            (currency) => currency.id === network.native_currency_id,
          )?.symbol ?? ""
        })`,
      })),
    [catalog],
  );

  async function onSubmit(values: AccountFormValues) {
    try {
      if (account) {
        await accountsRepository.rename(account.id, values.name);
        toast.success(t("renamed"));
        setOpen(false);
        onSaved(account.id);
      } else {
        const id = await accountsRepository.create(userId, values);
        toast.success(t("added", { name: values.name.trim() }));
        setOpen(false);
        onSaved(id);
      }
    } catch (error) {
      toastError(account ? "saveAccount" : "addAccount", error);
    }
  }

  const crypto = type === "crypto";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...triggerProps} />}>
        {triggerContent}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("renameTitle") : t("addTitle")}
          </DialogTitle>
          <DialogDescription>
            {editing && account
              ? t("renameDescription", { type: labels.ofAccount(account) })
              : t("addDescription")}
          </DialogDescription>
        </DialogHeader>

        <form
          id="account-form"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {editing ? null : (
            <>
              <ChoiceGroup
                legend={t("type")}
                name="type"
                options={ACCOUNT_TYPES}
                labelOf={(value: AccountType) => labels.type(value)}
                hintOf={(value: AccountType) => labels.typeHint(value)}
                selected={type}
                register={register}
              />

              {crypto ? (
                <ChoiceGroup
                  legend={t("source")}
                  name="source"
                  options={CRYPTO_SOURCES}
                  labelOf={(value: CryptoSource) => labels.source(value)}
                  hintOf={(value: CryptoSource) => labels.sourceHint(value)}
                  selected={source}
                  register={register}
                />
              ) : null}
            </>
          )}

          <FormField
            label={t("name")}
            htmlFor="account-name"
            error={errors.name?.message}
            hint={t(`nameHint.${type}`)}
          >
            <Input
              id="account-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
          </FormField>

          {!editing && crypto && source === "exchange" ? (
            <FormField
              label={t("exchange")}
              htmlFor="account-exchange"
              error={errors.exchange_code?.message}
              hint={t("exchangeHint")}
            >
              <Controller
                control={control}
                name="exchange_code"
                render={({ field }) => (
                  <SelectControl
                    id="account-exchange"
                    value={field.value}
                    onChange={field.onChange}
                    options={exchangeOptions}
                    invalid={Boolean(errors.exchange_code)}
                  />
                )}
              />
            </FormField>
          ) : null}

          {!editing && crypto && source === "onchain" ? (
            <>
              <FormField
                label={t("network")}
                htmlFor="account-network"
                error={errors.network_code?.message}
              >
                <Controller
                  control={control}
                  name="network_code"
                  render={({ field }) => (
                    <SelectControl
                      id="account-network"
                      value={field.value}
                      onChange={field.onChange}
                      options={networkOptions}
                      invalid={Boolean(errors.network_code)}
                    />
                  )}
                />
              </FormField>

              <FormField
                label={t("address")}
                htmlFor="account-address"
                error={errors.address?.message}
                hint={t("addressHint")}
              >
                <Input
                  id="account-address"
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono text-xs"
                  aria-invalid={Boolean(errors.address)}
                  {...register("address")}
                />
              </FormField>
            </>
          ) : null}
        </form>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            type="submit"
            form="account-form"
            disabled={isSubmitting || !catalog}
          >
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {editing ? t("save") : t("add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceGroup<Value extends string>({
  legend,
  name,
  options,
  labelOf,
  hintOf,
  selected,
  register,
}: {
  legend: string;
  name: "type" | "source";
  options: readonly Value[];
  labelOf: (value: Value) => string;
  hintOf: (value: Value) => string;
  selected: string;
  register: ReturnType<typeof useForm<AccountFormValues>>["register"];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((value) => (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-sm transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              selected === value
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/60",
            )}
          >
            <span className="flex items-center gap-2 font-medium">
              <input
                type="radio"
                value={value}
                aria-label={labelOf(value)}
                aria-describedby={`account-${name}-${value}-hint`}
                className="size-4 accent-primary"
                {...register(name)}
              />
              {labelOf(value)}
            </span>
            <span
              id={`account-${name}-${value}-hint`}
              className="text-xs text-muted-foreground"
            >
              {hintOf(value)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
