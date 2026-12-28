"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PasskeyNameForm } from "@/features/settings/components/passkey-name-form";
import { renamePasskey } from "@/features/settings/lib/repositories";
import {
  type PasskeyNameFormValues,
  passkeyNameSchema,
} from "@/features/settings/lib/schemas";
import { useToastError } from "@/i18n/use-toast-error";

export type RenamePasskeyDialogProps = {
  passkeyId: string;
  name: string;
  onRenamed: () => void;
};

export function RenamePasskeyDialog({
  passkeyId,
  name,
  onRenamed,
}: RenamePasskeyDialogProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys.rename");
  const toastError = useToastError();
  const [isOpen, setIsOpen] = React.useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasskeyNameFormValues>({
    resolver: zodResolver(passkeyNameSchema),
    defaultValues: { name },
  });

  function handleOpenChange(isNextOpen: boolean): void {
    reset({ name });
    setIsOpen(isNextOpen);
  }

  async function handleValid(values: PasskeyNameFormValues): Promise<void> {
    try {
      await renamePasskey(passkeyId, values);
    } catch (error) {
      toastError("renamePasskey", error);
      return;
    }
    setIsOpen(false);
    toast.success(t("renamed"));
    onRenamed();
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={<Button variant="ghost" size="icon-sm" />}
        aria-label={t("trigger", { name })}
      >
        <PencilIcon />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <PasskeyNameForm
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
            form="passkey-name-form"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
