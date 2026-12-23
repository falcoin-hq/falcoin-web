"use client";

import * as React from "react";

import { OfferTwoFactor } from "@/components/auth/offer-two-factor";
import { RequireAuth } from "@/components/auth/require-auth";
import { AppShell } from "@/components/layout/app-shell";

export default function BackOfficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <OfferTwoFactor />
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
