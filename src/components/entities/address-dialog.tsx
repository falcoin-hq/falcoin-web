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
import type { Account, AddressRow, Network } from "@/lib/queries";
import { addressesRepository } from "@/lib/repositories";
import { addressSchema, type AddressFormValues } from "@/lib/schemas";

export function AddressDialog({
  userId,
  accounts,
  networks,
  address,
  defaultAccountId,
  onSaved,
  triggerContent,
  triggerProps,
}: {
  userId: string;
  accounts: Account[];
  networks: Network[];
  address?: AddressRow;
  defaultAccountId?: string;
  onSaved: () => void;
  triggerContent: React.ReactNode;
  triggerProps?: React.ComponentProps<typeof Button>;
}) {
  const t = useTranslations("addressDialog");
  const labels = useAccountLabels();
  const toastError = useToastError();
  const [open, setOpen] = React.useState(false);
  const editing = Boolean(address);

  const cryptoAccounts = React.useMemo(
    () => accounts.filter((account) => account.type === "crypto"),
    [accounts],
  );

  const accountOptions = React.useMemo<SelectOption[]>(
    () =>
      cryptoAccounts.map((account) => ({
        value: account.id,
        label: `${account.name} (${labels.ofAccount(account)})`,
      })),
    [cryptoAccounts, labels],
  );

  const initial = React.useMemo<AddressFormValues>(
    () =>
      address
        ? {
            account_id: address.account_id,
            network_code: address.network_code,
            address: address.address,
            label: address.label ?? "",
          }
        : {
            account_id: defaultAccountId ?? cryptoAccounts[0]?.id ?? "",
            network_code: "",
            address: "",
            label: "",
          },
    [address, defaultAccountId, cryptoAccounts],
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: initial,
  });

  React.useEffect(() => {
    if (open) reset(initial);
  }, [open, initial, reset]);

  const accountId = useWatch({ control, name: "account_id" });
  const chosen = cryptoAccounts.find((account) => account.id === accountId);
  const walletNetwork =
    chosen?.source === "onchain" ? chosen.network_code : null;

  React.useEffect(() => {
    if (open && !editing && walletNetwork) {
      setValue("network_code", walletNetwork);
    }
  }, [open, editing, walletNetwork, setValue]);

  const networkOptions = React.useMemo<SelectOption[]>(
    () =>
      networks
        .filter((network) => !walletNetwork || network.code === walletNetwork)
        .map((network) => ({ value: network.code, label: network.name })),
    [networks, walletNetwork],
  );

  async function onSubmit(values: AddressFormValues) {
    try {
      if (address) {
        await addressesRepository.relabel(address.id, values.label);
        toast.success(t("updated"));
      } else {
        await addressesRepository.create(userId, values);
        toast.success(t("added"));
      }
      setOpen(false);
      onSaved();
    } catch (error) {
      toastError(address ? "saveAddress" : "addAddress", error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button {...triggerProps} />}>
        {triggerContent}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? t("editTitle") : t("addTitle")}</DialogTitle>
          <DialogDescription>
            {editing ? t("editDescription") : t("addDescription")}
          </DialogDescription>
        </DialogHeader>

        {!editing && cryptoAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("noCryptoAccount")}
          </p>
        ) : (
          <form
            id="address-form"
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {editing ? (
              <p className="break-all rounded-lg border bg-muted/40 px-3 py-2 font-mono text-xs">
                {address?.address}
              </p>
            ) : (
              <>
                <FormField
                  label={t("account")}
                  htmlFor="address-account"
                  error={errors.account_id?.message}
                >
                  <Controller
                    control={control}
                    name="account_id"
                    render={({ field }) => (
                      <SelectControl
                        id="address-account"
                        value={field.value}
                        onChange={field.onChange}
                        options={accountOptions}
                        invalid={Boolean(errors.account_id)}
                      />
                    )}
                  />
                </FormField>

                <FormField
                  label={t("network")}
                  htmlFor="address-network"
                  error={errors.network_code?.message}
                  hint={walletNetwork ? t("walletNetworkHint") : undefined}
                >
                  <Controller
                    control={control}
                    name="network_code"
                    render={({ field }) => (
                      <SelectControl
                        id="address-network"
                        value={field.value}
                        onChange={field.onChange}
                        options={networkOptions}
                        disabled={Boolean(walletNetwork)}
                        invalid={Boolean(errors.network_code)}
                      />
                    )}
                  />
                </FormField>

                <FormField
                  label={t("address")}
                  htmlFor="address-value"
                  error={errors.address?.message}
                  hint={t("addressHint")}
                >
                  <Input
                    id="address-value"
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono text-xs"
                    aria-invalid={Boolean(errors.address)}
                    {...register("address")}
                  />
                </FormField>
              </>
            )}

            <FormField
              label={t("label")}
              htmlFor="address-label"
              error={errors.label?.message}
              hint={t("labelHint")}
            >
              <Input
                id="address-label"
                autoComplete="off"
                aria-invalid={Boolean(errors.label)}
                {...register("label")}
              />
            </FormField>
          </form>
        )}

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            type="submit"
            form="address-form"
            disabled={isSubmitting || (!editing && cryptoAccounts.length === 0)}
          >
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {editing ? t("save") : t("add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
