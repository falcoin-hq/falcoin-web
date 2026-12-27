/*
 * The second factors of the account: the authenticator app and the security
 * keys or passkeys it has, each one removable, and the ways to add one.
 */
"use client";

import { ShieldCheckIcon, ShieldIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SecondFactorList } from "@/features/settings/components/second-factor-list";
import { SecurityKeyDialog } from "@/features/settings/components/security-key-dialog";
import { TwoFactorDialog } from "@/features/settings/components/two-factor-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useVerifiedFactors } from "@/hooks/use-verified-factors";
import { cn } from "@/lib/utils";

export function SecurityCard(): React.JSX.Element {
  const t = useTranslations("settings.security");
  const { refreshProfile } = useAuth();
  const factors = useVerifiedFactors();
  const [isTotpSetupOpen, setIsTotpSetupOpen] = React.useState(false);
  const isOn = factors.rows.length > 0;
  const hasTotp = factors.rows.some((factor) => factor.factor_type === "totp");
  const Icon = isOn ? ShieldCheckIcon : ShieldIcon;
  const { refresh } = factors;

  const handleFactorsChange = React.useCallback(() => {
    void refresh();
    refreshProfile();
  }, [refresh, refreshProfile]);

  function handleTotpSetupClose(): void {
    setIsTotpSetupOpen(false);
    handleFactorsChange();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon
            className={cn(
              "size-4",
              isOn ? "text-primary" : "text-muted-foreground",
            )}
            aria-hidden
          />
          {t("title")}
          {isOn ? <Badge variant="secondary">{t("on")}</Badge> : null}
        </CardTitle>
        <CardDescription>
          {isOn ? t("onDescription") : t("offDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <SecondFactorList factors={factors} onRemoved={handleFactorsChange} />
      </CardContent>

      <CardFooter className="flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => setIsTotpSetupOpen(true)}>
          {hasTotp ? t("replace") : t("setUp")}
        </Button>
        <SecurityKeyDialog onAdded={handleFactorsChange} />
      </CardFooter>

      <TwoFactorDialog
        isOpen={isTotpSetupOpen}
        onOpenChange={handleTotpSetupClose}
      />
    </Card>
  );
}
