/*
 * Deleting one's own account: type the username, then confirm once more on a
 * second screen with different words and buttons, so nothing here can be
 * finished by clicking twice in the same place. The Edge Function checks the
 * username again, and may refuse an account it protects.
 */
"use client";

import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DeleteAccountConfirmation } from "@/features/settings/components/delete-account-confirmation";
import { DeleteAccountUsernameStep } from "@/features/settings/components/delete-account-username-step";
import { deleteOwnAccount } from "@/features/settings/lib/repositories";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";
import { LOGIN_PATH } from "@/lib/paths";

export type DeleteAccountDialogProps = { username: string };

export function DeleteAccountDialog({
  username,
}: DeleteAccountDialogProps): React.JSX.Element {
  const t = useTranslations("deleteAccount");
  const toastError = useToastError();
  const { signOut } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");
  const [isConfirmed, setIsConfirmed] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  function handleOpenChange(isNextOpen: boolean): void {
    setConfirmation("");
    setIsConfirmed(false);
    setIsOpen(isNextOpen);
  }

  async function handleDelete(): Promise<void> {
    setIsSubmitting(true);
    try {
      await deleteOwnAccount(confirmation);
      await signOut();
      window.location.replace(LOGIN_PATH);
    } catch (error) {
      toastError("deleteOwnAccount", error);
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="destructive" />}>
        {t("trigger")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {isConfirmed ? (
          <DeleteAccountConfirmation
            username={username}
            isSubmitting={isSubmitting}
            onBack={() => setIsConfirmed(false)}
            onDelete={() => void handleDelete()}
          />
        ) : (
          <DeleteAccountUsernameStep
            username={username}
            confirmation={confirmation}
            onConfirmationChange={setConfirmation}
            onContinue={() => setIsConfirmed(true)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
