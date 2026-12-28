"use client";

import { Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { TotpCodeField } from "@/components/form/totp-code-field";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/i18n/use-error-message";
import { verifyTotpChallenge } from "@/lib/mfa/totp";

export type TotpChallengeFormProps = { factorId: string };

const CODE_LENGTH = 6;

export function TotpChallengeForm({
  factorId,
}: TotpChallengeFormProps): React.JSX.Element {
  const t = useTranslations("login.challenge");
  const describe = useErrorMessage();
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const verifying = React.useRef(false);

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (verifying.current) return;
    verifying.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      await verifyTotpChallenge(factorId, code);
    } catch (cause) {
      setError(describe(cause));
      setCode("");
      setIsSubmitting(false);
      verifying.current = false;
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-3"
      noValidate
    >
      <TotpCodeField
        value={code}
        onChange={(next) => {
          setCode(next);
          setError(null);
        }}
        error={error}
      />

      <Button
        type="submit"
        className="w-full"
        disabled={isSubmitting || code.length !== CODE_LENGTH}
      >
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {t("verify")}
      </Button>
    </form>
  );
}
