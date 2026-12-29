/*
 * The second factor of the account: its authenticator app, removable, and the
 * way to set one up or replace it.
 */
"use client";

import { ShieldCheckIcon, ShieldIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { DocsInfoLink } from "@/components/docs/docs-info-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SecondFactorList } from "@/features/settings/components/second-factor-list";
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
        <CardAction>
          <DocsInfoLink topic="twoFactor" />
        </CardAction>
      </CardHeader>

      <CardContent>
        <SecondFactorList factors={factors} onRemoved={handleFactorsChange} />
      </CardContent>

      <CardFooter className="justify-end">
        <Button variant="outline" onClick={() => setIsTotpSetupOpen(true)}>
          {isOn ? t("replace") : t("setUp")}
        </Button>
      </CardFooter>

      <TwoFactorDialog
        isOpen={isTotpSetupOpen}
        onOpenChange={handleTotpSetupClose}
      />
    </Card>
  );
}
