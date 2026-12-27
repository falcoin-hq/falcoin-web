"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { FormField } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export type DeleteAccountUsernameStepProps = {
  username: string;
  confirmation: string;
  onConfirmationChange: (confirmation: string) => void;
  onContinue: () => void;
};

export function DeleteAccountUsernameStep({
  username,
  confirmation,
  onConfirmationChange,
  onContinue,
}: DeleteAccountUsernameStepProps): React.JSX.Element {
  const t = useTranslations("deleteAccount");
  const isMatching =
    confirmation.trim().toLowerCase() === username.toLowerCase();

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>

      <FormField
        label={t("typeToConfirm", { username })}
        htmlFor="delete-confirmation"
      >
        <Input
          id="delete-confirmation"
          value={confirmation}
          onChange={(event) => onConfirmationChange(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={confirmation !== "" && !isMatching}
        />
      </FormField>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          {t("cancel")}
        </DialogClose>
        <Button
          variant="destructive"
          onClick={onContinue}
          disabled={!isMatching}
        >
          {t("continue")}
        </Button>
      </DialogFooter>
    </>
  );
}
