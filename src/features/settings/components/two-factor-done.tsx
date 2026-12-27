"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TwoFactorDone(): React.JSX.Element {
  const t = useTranslations("twoFactor");

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <CheckCircle2Icon className="size-4 text-primary" aria-hidden />
          {t("on")}
        </DialogTitle>
        <DialogDescription>{t("onDetail")}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button />}>{t("done")}</DialogClose>
      </DialogFooter>
    </>
  );
}
