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
import { useToastError } from "@/i18n/use-toast-error";
import { removeFactor } from "@/lib/mfa/factors";

export type RemoveFactorDialogProps = {
  factorId: string;
  name: string;
  onRemoved: () => void;
};

export function RemoveFactorDialog({
  factorId,
  name,
  onRemoved,
}: RemoveFactorDialogProps): React.JSX.Element {
  const t = useTranslations("settings.security.remove");
  const toastError = useToastError();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isRemoving, setIsRemoving] = React.useState(false);

  async function handleRemove(): Promise<void> {
    setIsRemoving(true);
    try {
      await removeFactor(factorId);
      setIsOpen(false);
      toast.success(t("removed"));
      onRemoved();
    } catch (error) {
      toastError("removeFactor", error);
    } finally {
      setIsRemoving(false);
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
            disabled={isRemoving}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            variant="destructive"
            onClick={() => void handleRemove()}
            disabled={isRemoving}
          >
            {isRemoving ? <Loader2Icon className="animate-spin" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
