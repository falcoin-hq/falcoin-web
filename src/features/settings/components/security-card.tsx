"use client";

import { Loader2Icon, ShieldCheckIcon, ShieldIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TwoFactorDialog } from "@/features/settings/components/two-factor-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useToastError } from "@/i18n/use-toast-error";
import { removeTotpFactors } from "@/lib/mfa/totp";
import { cn } from "@/lib/utils";

export type SecurityCardProps = { isMfaEnabled: boolean };

export function SecurityCard({
  isMfaEnabled,
}: SecurityCardProps): React.JSX.Element {
  const t = useTranslations("settings.security");
  const toastError = useToastError();
  const { refreshProfile } = useAuth();
  const [isDisabling, setIsDisabling] = React.useState(false);
  const [isSetupOpen, setIsSetupOpen] = React.useState(false);

  async function handleTurnOff(): Promise<void> {
    setIsDisabling(true);
    try {
      await removeTotpFactors();
      toast.success(t("turnedOff"));
      refreshProfile();
    } catch (error) {
      toastError("turnOffTwoFactor", error);
    } finally {
      setIsDisabling(false);
    }
  }

  const Icon = isMfaEnabled ? ShieldCheckIcon : ShieldIcon;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon
            className={cn(
              "size-4",
              isMfaEnabled ? "text-primary" : "text-muted-foreground",
            )}
            aria-hidden
          />
          {t("title")}
          {isMfaEnabled ? <Badge variant="secondary">{t("on")}</Badge> : null}
        </CardTitle>
        <CardDescription>
          {isMfaEnabled ? t("onDescription") : t("offDescription")}
        </CardDescription>
      </CardHeader>

      <CardFooter className="justify-end gap-2">
        {isMfaEnabled ? (
          <>
            <Button
              variant="outline"
              onClick={() => void handleTurnOff()}
              disabled={isDisabling}
            >
              {isDisabling ? <Loader2Icon className="animate-spin" /> : null}
              {t("turnOff")}
            </Button>
            <Button variant="outline" onClick={() => setIsSetupOpen(true)}>
              {t("replace")}
            </Button>
          </>
        ) : (
          <Button onClick={() => setIsSetupOpen(true)}>{t("setUp")}</Button>
        )}
      </CardFooter>

      <TwoFactorDialog isOpen={isSetupOpen} onOpenChange={setIsSetupOpen} />
    </Card>
  );
}
