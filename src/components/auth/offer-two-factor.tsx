"use client";

import * as React from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { TwoFactorDialog } from "@/components/entities/two-factor-dialog";

export function OfferTwoFactor() {
  const { loading, profile } = useAuth();
  const [dismissed, setDismissed] = React.useState(false);

  const owed =
    !loading && profile?.mfa_prompted_at === null && !profile.mfa_enabled;

  return (
    <TwoFactorDialog
      welcome
      open={Boolean(owed) && !dismissed}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
    />
  );
}
