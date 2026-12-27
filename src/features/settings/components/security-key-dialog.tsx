/*
 * Adding a security key or a passkey as a second factor: name it, then the
 * browser asks the key or the device to confirm. Registering enrolls and
 * verifies it in one step.
 */
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRoundIcon, Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { SecurityKeyNameForm } from "@/features/settings/components/security-key-name-form";
import {
  type SecurityKeyFormValues,
  securityKeySchema,
} from "@/features/settings/lib/schemas";
import { useToastError } from "@/i18n/use-toast-error";
import { canUseSecurityKeys, registerSecurityKey } from "@/lib/mfa/webauthn";

export type SecurityKeyDialogProps = { onAdded: () => void };

export function SecurityKeyDialog({
  onAdded,
}: SecurityKeyDialogProps): React.JSX.Element {
  const t = useTranslations("securityKey");
  const actions = useTranslations("settings.security");
  const toastError = useToastError();
  const [isOpen, setIsOpen] = React.useState(false);
  const isSupported = canUseSecurityKeys();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SecurityKeyFormValues>({
    resolver: zodResolver(securityKeySchema),
    defaultValues: { name: "" },
  });

  function handleOpenChange(isNextOpen: boolean): void {
    reset({ name: "" });
    setIsOpen(isNextOpen);
  }

  async function handleValid(values: SecurityKeyFormValues): Promise<void> {
    try {
      await registerSecurityKey(values.name);
    } catch (error) {
      toastError("addSecurityKey", error);
      return;
    }
    setIsOpen(false);
    toast.success(t("added"));
    onAdded();
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>
        <KeyRoundIcon />
        {actions("addKey")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {isSupported ? null : (
          <p role="alert" className="text-sm text-destructive">
            {t("unsupported")}
          </p>
        )}

        <SecurityKeyNameForm
          register={register}
          error={errors.name?.message}
          onSubmit={handleSubmit(handleValid)}
        />

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            type="submit"
            form="security-key-form"
            disabled={!isSupported || isSubmitting}
          >
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
