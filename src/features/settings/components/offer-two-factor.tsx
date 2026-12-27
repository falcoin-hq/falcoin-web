/*
 * Offers once, right after signing up, to set up an authenticator app. Closing
 * the offer stamps the profile so it is not offered again.
 */
"use client";

import * as React from "react";

import { TwoFactorDialog } from "@/features/settings/components/two-factor-dialog";
import { useAuth } from "@/hooks/use-auth";

export function OfferTwoFactor(): React.JSX.Element {
  const { isLoading, profile } = useAuth();
  const [isDismissed, setIsDismissed] = React.useState(false);

  const isOwed =
    !isLoading && profile?.mfa_prompted_at === null && !profile.mfa_enabled;

  return (
    <TwoFactorDialog
      isWelcome
      isOpen={isOwed && !isDismissed}
      onOpenChange={(isOpen) => {
        if (!isOpen) setIsDismissed(true);
      }}
    />
  );
}
