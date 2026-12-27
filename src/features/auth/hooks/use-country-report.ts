/*
 * Reports the country the browser calls from on the profile, when it changed.
 * It is telemetry: a failure is ignored rather than interrupting a sign-in.
 */
"use client";

import * as React from "react";

import { reportCountry } from "@/features/auth/lib/repositories";
import { detectCountry } from "@/lib/country";
import type { Profile } from "@/lib/profile";

function ignoreTelemetryFailure(): undefined {
  return undefined;
}

export function useCountryReport(profile: Profile | null): void {
  const profileId = profile?.id ?? null;
  const knownCountry = profile?.last_country ?? null;

  React.useEffect(() => {
    if (!profileId) return;

    let isActive = true;

    void detectCountry()
      .then((code) => {
        if (!isActive || !code || code === knownCountry) return;
        return reportCountry(profileId, code);
      })
      .catch(ignoreTelemetryFailure);

    return () => {
      isActive = false;
    };
  }, [profileId, knownCountry]);
}
