"use client";

import { Loader2Icon, TriangleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type DeleteAccountConfirmationProps = {
  username: string;
  isSubmitting: boolean;
  onBack: () => void;
  onDelete: () => void;
};

export function DeleteAccountConfirmation({
  username,
  isSubmitting,
  onBack,
  onDelete,
}: DeleteAccountConfirmationProps): React.JSX.Element {
  const t = useTranslations("deleteAccount");

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <TriangleAlertIcon className="size-4 text-destructive" aria-hidden />
          {t("sureTitle")}
        </DialogTitle>
        <DialogDescription>
          {t.rich("sureDetail", {
            username,
            name: (chunks) => <span className="font-medium">{chunks}</span>,
          })}
        </DialogDescription>
      </DialogHeader>

      <DialogFooter>
        <Button variant="outline" onClick={onBack} disabled={isSubmitting}>
          {t("goBack")}
        </Button>
        <Button
          variant="destructive"
          onClick={onDelete}
          disabled={isSubmitting}
        >
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          {t("confirm")}
        </Button>
      </DialogFooter>
    </>
  );
}
