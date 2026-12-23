/*
 * Deleting one's own account: type the username, then confirm once more on a
 * second screen with different words and buttons, so nothing here can be
 * finished by clicking twice in the same place. The Edge Function checks the
 * username again, and refuses a superadmin.
 */
"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Loader2Icon, TriangleAlertIcon } from "lucide-react";

import { FormField } from "@/components/form/form-field";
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
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth/auth-provider";
import { useToastError } from "@/i18n/use-error-messages";
import { profilesRepository } from "@/lib/repositories";

export function DeleteAccountDialog({ username }: { username: string }) {
  const t = useTranslations("deleteAccount");
  const toastError = useToastError();
  const { signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");
  const [confirmed, setConfirmed] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const matches = confirmation.trim().toLowerCase() === username.toLowerCase();

  function setDialogOpen(next: boolean) {
    setConfirmation("");
    setConfirmed(false);
    setOpen(next);
  }

  async function onDelete() {
    setSubmitting(true);

    try {
      await profilesRepository.deleteOwnAccount(confirmation);
      await signOut();
      window.location.replace("/login/");
    } catch (error) {
      toastError("deleteOwnAccount", error);
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setDialogOpen}>
      <DialogTrigger render={<Button variant="destructive" />}>
        {t("trigger")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {confirmed ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <TriangleAlertIcon
                  className="size-4 text-destructive"
                  aria-hidden
                />
                {t("sureTitle")}
              </DialogTitle>
              <DialogDescription>
                {t.rich("sureDetail", {
                  username,
                  name: (chunks) => (
                    <span className="font-medium">{chunks}</span>
                  ),
                })}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setConfirmed(false)}
                disabled={submitting}
              >
                {t("goBack")}
              </Button>
              <Button
                variant="destructive"
                onClick={() => void onDelete()}
                disabled={submitting}
              >
                {submitting ? <Loader2Icon className="animate-spin" /> : null}
                {t("confirm")}
              </Button>
            </DialogFooter>
          </>
        ) : (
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
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={confirmation !== "" && !matches}
              />
            </FormField>

            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                {t("cancel")}
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => setConfirmed(true)}
                disabled={!matches}
              >
                {t("continue")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
