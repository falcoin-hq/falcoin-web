"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Controller,
  useForm,
  type Control,
  type FieldErrors,
  type Path,
  type UseFormRegister,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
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
import { CurrencyPicker } from "@/components/form/currency-picker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isManualAccount } from "@/lib/accounts";
import { useToastError } from "@/i18n/use-error-messages";
import { useTransactionTypeLabel } from "@/i18n/use-transaction-type-label";
import type { Account, AccountCatalog, TransactionRow } from "@/lib/queries";
import { transactionsRepository } from "@/lib/repositories";
import {
  recategorizeSchema,
  transactionSchema,
  type RecategorizeFormValues,
  type TransactionFormValues,
} from "@/lib/schemas";

export function toLocalInput(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

const text = (value: number | null) => (value === null ? "" : String(value));

function transactionFormValues(
  transaction: TransactionRow | undefined,
  defaultAccountId: string,
): TransactionFormValues {
  if (!transaction) {
    return {
      account_id: defaultAccountId,
      type_code: "uncategorized",
      occurred_at: toLocalInput(new Date()),
      sent_amount: "",
      sent_currency_id: "",
      received_amount: "",
      received_currency_id: "",
      fee_amount: "",
      fee_currency_id: "",
      counterparty_account_id: "",
      note: "",
    };
  }

  return {
    account_id: transaction.account_id,
    type_code: transaction.type_code,
    occurred_at: toLocalInput(transaction.occurred_at),
    sent_amount: text(transaction.sent_amount),
    sent_currency_id: text(transaction.sent_currency_id),
    received_amount: text(transaction.received_amount),
    received_currency_id: text(transaction.received_currency_id),
    fee_amount: text(transaction.fee_amount),
    fee_currency_id: text(transaction.fee_currency_id),
    counterparty_account_id: transaction.counterparty_account_id ?? "",
    note: transaction.note ?? "",
  };
}

export function TransactionDialog({
  userId,
  accounts,
  catalog,
  transaction,
  mode,
  defaultAccountId,
  onSaved,
  triggerContent,
  triggerProps,
}: {
  userId: string;
  accounts: Account[];
  catalog: AccountCatalog | null;
  transaction?: TransactionRow;
  mode: "create" | "edit" | "recategorize";
  defaultAccountId?: string;
  onSaved: () => void;
  triggerContent: React.ReactNode;
  triggerProps?: React.ComponentProps<typeof Button>;
}) {
  const t = useTranslations("transactionDialog");
  const typeLabel = useTransactionTypeLabel();
  const [open, setOpen] = React.useState(false);

  const typeOptions = React.useMemo<SelectOption[]>(
    () =>
      (catalog?.transactionTypes ?? []).map((type) => ({
        value: type.code,
        label: typeLabel(type.code, type.label),
      })),
    [catalog, typeLabel],
  );

  const counterpartyOptions = React.useMemo<SelectOption[]>(
    () => [
      { value: "", label: t("none") },
      ...accounts
        .filter((account) => account.id !== transaction?.account_id)
        .map((account) => ({ value: account.id, label: account.name })),
    ],
    [accounts, transaction, t],
  );

  const title = t(`title.${mode}`);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...triggerProps} />}>
        {triggerContent}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {mode === "recategorize"
              ? t("recategorizeDescription")
              : t("manualDescription")}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          mode === "recategorize" && transaction ? (
            <RecategorizeForm
              transaction={transaction}
              typeOptions={typeOptions}
              counterpartyOptions={counterpartyOptions}
              onDone={() => {
                setOpen(false);
                onSaved();
              }}
            />
          ) : (
            <FullForm
              userId={userId}
              accounts={accounts}
              catalog={catalog}
              transaction={transaction}
              defaultAccountId={defaultAccountId}
              typeOptions={typeOptions}
              counterpartyOptions={counterpartyOptions}
              onDone={() => {
                setOpen(false);
                onSaved();
              }}
            />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Footer({
  form,
  submitting,
  label,
}: {
  form: string;
  submitting: boolean;
  label: string;
}) {
  const t = useTranslations("transactionDialog");

  return (
    <DialogFooter>
      <DialogClose render={<Button variant="outline" />} disabled={submitting}>
        {t("cancel")}
      </DialogClose>
      <Button type="submit" form={form} disabled={submitting}>
        {submitting ? <Loader2Icon className="animate-spin" /> : null}
        {label}
      </Button>
    </DialogFooter>
  );
}

function RecategorizeForm({
  transaction,
  typeOptions,
  counterpartyOptions,
  onDone,
}: {
  transaction: TransactionRow;
  typeOptions: SelectOption[];
  counterpartyOptions: SelectOption[];
  onDone: () => void;
}) {
  const t = useTranslations("transactionDialog");
  const toastError = useToastError();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecategorizeFormValues>({
    resolver: zodResolver(recategorizeSchema),
    defaultValues: {
      type_code: transaction.type_code,
      counterparty_account_id: transaction.counterparty_account_id ?? "",
      note: transaction.note ?? "",
    },
  });

  async function onSubmit(values: RecategorizeFormValues) {
    try {
      await transactionsRepository.recategorize(transaction.id, values);
      toast.success(t("recategorized"));
      onDone();
    } catch (error) {
      toastError("recategorizeTransaction", error);
    }
  }

  return (
    <>
      <form
        id="recategorize-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <ClassificationFields
          control={control}
          register={register}
          errors={errors}
          typeOptions={typeOptions}
          counterpartyOptions={counterpartyOptions}
        />
      </form>
      <Footer
        form="recategorize-form"
        submitting={isSubmitting}
        label={t("save")}
      />
    </>
  );
}

function FullForm({
  userId,
  accounts,
  catalog,
  transaction,
  defaultAccountId,
  typeOptions,
  counterpartyOptions,
  onDone,
}: {
  userId: string;
  accounts: Account[];
  catalog: AccountCatalog | null;
  transaction?: TransactionRow;
  defaultAccountId?: string;
  typeOptions: SelectOption[];
  counterpartyOptions: SelectOption[];
  onDone: () => void;
}) {
  const t = useTranslations("transactionDialog");
  const toastError = useToastError();
  const manualAccounts = React.useMemo(
    () => accounts.filter((account) => isManualAccount(account)),
    [accounts],
  );

  const accountOptions = React.useMemo<SelectOption[]>(
    () =>
      manualAccounts.map((account) => ({
        value: account.id,
        label: account.name,
      })),
    [manualAccounts],
  );

  const currencies = catalog?.currencies ?? [];

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: transactionFormValues(
      transaction,
      defaultAccountId &&
        manualAccounts.some((account) => account.id === defaultAccountId)
        ? defaultAccountId
        : (manualAccounts[0]?.id ?? ""),
    ),
  });

  async function onSubmit(values: TransactionFormValues) {
    try {
      if (transaction) {
        await transactionsRepository.update(transaction.id, values);
        toast.success(t("updated"));
      } else {
        await transactionsRepository.create(userId, values);
        toast.success(t("added"));
      }
      onDone();
    } catch (error) {
      toastError(transaction ? "saveTransaction" : "addTransaction", error);
    }
  }

  if (manualAccounts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t("noManualAccount")}</p>
    );
  }

  const sides = [
    ["sent", "sent_amount", "sent_currency_id"],
    ["received", "received_amount", "received_currency_id"],
    ["fee", "fee_amount", "fee_currency_id"],
  ] as const;

  return (
    <>
      <form
        id="transaction-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t("account")}
            htmlFor="transaction-account"
            error={errors.account_id?.message}
          >
            <Controller
              control={control}
              name="account_id"
              render={({ field }) => (
                <SelectControl
                  id="transaction-account"
                  value={field.value}
                  onChange={field.onChange}
                  options={accountOptions}
                  disabled={Boolean(transaction)}
                  invalid={Boolean(errors.account_id)}
                />
              )}
            />
          </FormField>

          <FormField
            label={t("date")}
            htmlFor="transaction-date"
            error={errors.occurred_at?.message}
          >
            <Input
              id="transaction-date"
              type="datetime-local"
              aria-invalid={Boolean(errors.occurred_at)}
              {...register("occurred_at")}
            />
          </FormField>
        </div>

        {sides.map(([side, amountField, currencyField]) => (
          <div
            key={amountField}
            className="grid gap-4 sm:grid-cols-[1fr_16rem]"
          >
            <FormField
              label={t(`sides.${side}`)}
              htmlFor={`transaction-${amountField}`}
              error={errors[amountField]?.message}
            >
              <Input
                id={`transaction-${amountField}`}
                inputMode="decimal"
                autoComplete="off"
                aria-invalid={Boolean(errors[amountField])}
                {...register(amountField)}
              />
            </FormField>
            <FormField
              label={t(`sides.${side}Currency`)}
              htmlFor={`transaction-${currencyField}`}
              error={errors[currencyField]?.message}
            >
              <Controller
                control={control}
                name={currencyField}
                render={({ field }) => (
                  <CurrencyPicker
                    id={`transaction-${currencyField}`}
                    value={field.value}
                    onChange={field.onChange}
                    currencies={currencies}
                    placeholder={t("none")}
                    invalid={Boolean(errors[currencyField])}
                  />
                )}
              />
            </FormField>
          </div>
        ))}

        <ClassificationFields
          control={control}
          register={register}
          errors={errors}
          typeOptions={typeOptions}
          counterpartyOptions={counterpartyOptions}
        />
      </form>
      <Footer
        form="transaction-form"
        submitting={isSubmitting}
        label={transaction ? t("save") : t("add")}
      />
    </>
  );
}

function ClassificationFields<
  Values extends RecategorizeFormValues | TransactionFormValues,
>({
  control,
  register,
  errors,
  typeOptions,
  counterpartyOptions,
}: {
  control: Control<Values>;
  register: UseFormRegister<Values>;
  errors: FieldErrors<RecategorizeFormValues>;
  typeOptions: SelectOption[];
  counterpartyOptions: SelectOption[];
}) {
  const t = useTranslations("transactionDialog");
  const typeField = "type_code" as Path<Values>;
  const counterpartyField = "counterparty_account_id" as Path<Values>;
  const noteField = "note" as Path<Values>;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={t("category")}
          htmlFor="transaction-type"
          error={errors.type_code?.message}
        >
          <Controller
            control={control}
            name={typeField}
            render={({ field }) => (
              <SelectControl
                id="transaction-type"
                value={String(field.value)}
                onChange={field.onChange}
                options={typeOptions}
                invalid={Boolean(errors.type_code)}
              />
            )}
          />
        </FormField>

        <FormField
          label={t("otherSide")}
          htmlFor="transaction-counterparty"
          error={errors.counterparty_account_id?.message}
          hint={t("otherSideHint")}
        >
          <Controller
            control={control}
            name={counterpartyField}
            render={({ field }) => (
              <SelectControl
                id="transaction-counterparty"
                value={String(field.value)}
                onChange={field.onChange}
                options={counterpartyOptions}
                placeholder={t("none")}
                invalid={Boolean(errors.counterparty_account_id)}
              />
            )}
          />
        </FormField>
      </div>

      <FormField
        label={t("note")}
        htmlFor="transaction-note"
        error={errors.note?.message}
      >
        <Textarea
          id="transaction-note"
          rows={2}
          aria-invalid={Boolean(errors.note)}
          {...register(noteField)}
        />
      </FormField>
    </>
  );
}
