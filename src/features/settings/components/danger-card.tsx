"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteAccountDialog } from "@/features/settings/components/delete-account-dialog";
import { EraseDataDialog } from "@/features/settings/components/erase-data-dialog";

export type DangerCardProps = {
  username: string;
  isSuperadmin: boolean;
};

export function DangerCard({
  username,
  isSuperadmin,
}: DangerCardProps): React.JSX.Element {
  const t = useTranslations("settings.danger");

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="divide-y">
        <div className="flex items-center justify-between gap-4 pb-4">
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("eraseTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("eraseDetail")}</p>
          </div>
          <EraseDataDialog />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4">
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("deleteTitle")}</p>
            <p className="text-sm text-muted-foreground">
              {isSuperadmin ? t("deleteSuperadmin") : t("deleteDetail")}
            </p>
          </div>
          {isSuperadmin ? null : <DeleteAccountDialog username={username} />}
        </div>
      </CardContent>
    </Card>
  );
}
