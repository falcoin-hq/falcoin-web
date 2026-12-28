"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import { PasskeyRow } from "@/features/settings/components/passkey-row";
import type { Passkey } from "@/features/settings/lib/passkeys";
import type { ListResult } from "@/hooks/use-list";
import { useErrorMessage } from "@/i18n/use-error-message";

export type PasskeyListProps = {
  passkeys: ListResult<Passkey>;
  onChange: () => void;
};

export function PasskeyList({
  passkeys,
  onChange,
}: PasskeyListProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys");
  const describe = useErrorMessage();

  if (passkeys.isLoading) {
    return (
      <Loader2Icon
        className="mx-auto size-5 animate-spin text-muted-foreground"
        aria-hidden
      />
    );
  }

  if (passkeys.error) {
    return (
      <div role="alert" className="space-y-2 text-sm text-destructive">
        <p>{describe(passkeys.error)}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void passkeys.refresh()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (passkeys.rows.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <ul aria-label={t("list")} className="divide-y text-sm">
      {passkeys.rows.map((passkey) => (
        <PasskeyRow key={passkey.id} passkey={passkey} onChange={onChange} />
      ))}
    </ul>
  );
}
