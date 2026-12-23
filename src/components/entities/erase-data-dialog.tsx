"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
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
import { useToastError } from "@/i18n/use-error-messages";
import { profilesRepository } from "@/lib/repositories";

export function EraseDataDialog() {
  const t = useTranslations("eraseData");
  const toastError = useToastError();
  const { refreshProfile } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function onErase() {
    setSubmitting(true);

    try {
      await profilesRepository.eraseOwnData();
      refreshProfile();
      setOpen(false);
      toast.success(t("erased"), { description: t("erasedDetail") });
    } catch (error) {
      toastError("eraseData", error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
          <li>{t("trackedAccounts")}</li>
          <li>{t("providerData")}</li>
        </ul>

        <p className="text-sm text-muted-foreground">{t("kept")}</p>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" />}
            disabled={submitting}
          >
            {t("cancel")}
          </DialogClose>
          <Button onClick={() => void onErase()} disabled={submitting}>
            {submitting ? <Loader2Icon className="animate-spin" /> : null}
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
