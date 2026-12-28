"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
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
import { deletePasskey } from "@/features/settings/lib/repositories";
import { useToastError } from "@/i18n/use-toast-error";

export type DeletePasskeyDialogProps = {
  passkeyId: string;
  name: string;
  onDeleted: () => void;
};

export function DeletePasskeyDialog({
  passkeyId,
  name,
  onDeleted,
}: DeletePasskeyDialogProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys.delete");
  const toastError = useToastError();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleDelete(): Promise<void> {
    setIsDeleting(true);
    try {
      await deletePasskey(passkeyId);
      setIsOpen(false);
      toast.success(t("deleted"));
      onDeleted();
    } catch (error) {
      toastError("deletePasskey", error);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={<Button variant="ghost" size="icon-sm" />}
        aria-label={t("trigger", { name })}
      >
        <Trash2Icon />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("detail", { name })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isDeleting}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
          >
            {isDeleting ? <Loader2Icon className="animate-spin" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
