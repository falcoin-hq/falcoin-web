/*
 * Adds a passkey for this account: the browser asks the device, the password
 * manager or the security key to create one, and that confirmation is all it
 * takes. A prompt the person dismisses ends quietly.
 */
"use client";

import { Loader2Icon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { addPasskey } from "@/features/settings/lib/repositories";
import { useToastError } from "@/i18n/use-toast-error";
import {
  canUsePasskeys,
  isPasskeyPromptDismissed,
} from "@/lib/passkey-support";

export type AddPasskeyButtonProps = { onAdded: () => void };

export function AddPasskeyButton({
  onAdded,
}: AddPasskeyButtonProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys");
  const toastError = useToastError();
  const [isAdding, setIsAdding] = React.useState(false);
  const [isUnavailable, setIsUnavailable] = React.useState(false);

  async function handleClick(): Promise<void> {
    if (!canUsePasskeys()) {
      setIsUnavailable(true);
      return;
    }

    setIsAdding(true);
    try {
      await addPasskey();
      toast.success(t("addedToast"));
      onAdded();
    } catch (error) {
      if (!isPasskeyPromptDismissed(error)) toastError("addPasskey", error);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="outline"
        onClick={() => void handleClick()}
        disabled={isAdding}
      >
        {isAdding ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
        {t("add")}
      </Button>
      {isUnavailable ? (
        <p role="alert" className="text-sm text-destructive">
          {t("unavailable")}
        </p>
      ) : null}
    </div>
  );
}
