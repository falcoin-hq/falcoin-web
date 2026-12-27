"use client";

import { Loader2Icon } from "lucide-react";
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
import { eraseOwnData } from "@/features/settings/lib/repositories";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";

export function EraseDataDialog(): React.JSX.Element {
  const t = useTranslations("eraseData");
  const toastError = useToastError();
  const { refreshProfile } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleErase(): Promise<void> {
    setIsSubmitting(true);
    try {
      await eraseOwnData();
      refreshProfile();
      setIsOpen(false);
      toast.success(t("erased"), { description: t("erasedDetail") });
    } catch (error) {
      toastError("eraseData", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        {t("trigger")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t("signInTrace")}</li>
          <li>{t("providerData")}</li>
        </ul>

        <p className="text-sm text-muted-foreground">{t("kept")}</p>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button onClick={() => void handleErase()} disabled={isSubmitting}>
            {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
