import type * as React from "react";

import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { OfferTwoFactor } from "@/features/settings/components/offer-two-factor";

export type SignedInLayoutProps = { children: React.ReactNode };

export default function SignedInLayout({
  children,
}: SignedInLayoutProps): React.JSX.Element {
  return (
    <RequireAuth>
      <OfferTwoFactor />
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
