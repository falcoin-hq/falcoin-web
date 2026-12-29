/*
 * The passkeys of the account: each one a way to sign in without a password,
 * listed with when it was added and last used, renamable and deletable, and
 * the way to add one from this device.
 */
"use client";

import { useTranslations } from "next-intl";
import type * as React from "react";

import { DocsInfoLink } from "@/components/docs/docs-info-link";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AddPasskeyButton } from "@/features/settings/components/add-passkey-button";
import { PasskeyList } from "@/features/settings/components/passkey-list";
import { usePasskeys } from "@/features/settings/hooks/use-passkeys";

export function PasskeysCard(): React.JSX.Element {
  const t = useTranslations("settings.passkeys");
  const passkeys = usePasskeys();

  function handleChange(): void {
    void passkeys.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
        <CardAction>
          <DocsInfoLink topic="passkeys" />
        </CardAction>
      </CardHeader>

      <CardContent>
        <PasskeyList passkeys={passkeys} onChange={handleChange} />
      </CardContent>

      <CardFooter className="justify-end">
        <AddPasskeyButton onAdded={handleChange} />
      </CardFooter>
    </Card>
  );
}
