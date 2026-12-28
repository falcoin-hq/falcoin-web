"use client";

import { KeyRoundIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type * as React from "react";

import { DeletePasskeyDialog } from "@/features/settings/components/delete-passkey-dialog";
import { RenamePasskeyDialog } from "@/features/settings/components/rename-passkey-dialog";
import type { Passkey } from "@/features/settings/lib/passkeys";
import { useFormat } from "@/i18n/use-format";

export type PasskeyRowProps = {
  passkey: Passkey;
  onChange: () => void;
};

export function PasskeyRow({
  passkey,
  onChange,
}: PasskeyRowProps): React.JSX.Element {
  const t = useTranslations("settings.passkeys");
  const format = useFormat();
  const name = passkey.friendly_name || t("unnamed");
  const added = t("added", { date: format.dateTime(passkey.created_at) });

  return (
    <li className="flex items-center justify-between gap-4 py-2">
      <div className="flex min-w-0 items-center gap-3">
        <KeyRoundIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="truncate font-medium">{name}</p>
          <p className="text-muted-foreground">
            {passkey.last_used_at
              ? `${added} · ${t("lastUsed", { date: format.dateTime(passkey.last_used_at) })}`
              : added}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center">
        <RenamePasskeyDialog
          passkeyId={passkey.id}
          name={name}
          onRenamed={onChange}
        />
        <DeletePasskeyDialog
          passkeyId={passkey.id}
          name={name}
          onDeleted={onChange}
        />
      </div>
    </li>
  );
}
