"use client";

import { KeyRoundIcon, Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/i18n/use-error-message";
import type { SecondFactor } from "@/lib/mfa/factors";
import { authenticateWithSecurityKey } from "@/lib/mfa/webauthn";

export type SecurityKeyChallengeProps = { keys: SecondFactor[] };

export function SecurityKeyChallenge({
  keys,
}: SecurityKeyChallengeProps): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const describe = useErrorMessage();
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleUse(factorId: string): Promise<void> {
    setPendingId(factorId);
    setError(null);
    try {
      await authenticateWithSecurityKey(factorId);
    } catch (cause) {
      setError(describe(cause));
      setPendingId(null);
    }
  }

  function labelOf(key: SecondFactor): string {
    return keys.length > 1 && key.friendly_name
      ? t("useNamedKey", { name: key.friendly_name })
      : t("useKey");
  }

  return (
    <div className="space-y-2">
      {keys.map((key) => (
        <Button
          key={key.id}
          className="w-full"
          onClick={() => void handleUse(key.id)}
          disabled={pendingId !== null}
        >
          {pendingId === key.id ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <KeyRoundIcon />
          )}
          {labelOf(key)}
        </Button>
      ))}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
