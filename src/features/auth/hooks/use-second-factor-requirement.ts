/*
 * Whether the current access token still owes its second factor. Known per
 * token: a new token after the second factor is checked again, and a failed
 * check counts as nothing owed, so a sign-in is never stuck on it.
 */
"use client";

import * as React from "react";

import { isSecondFactorRequired } from "@/lib/mfa/assurance";

type RequirementForToken = { token: string; isRequired: boolean };

export type SecondFactorRequirement = {
  isKnown: boolean;
  isRequired: boolean;
};

export function useSecondFactorRequirement(
  accessToken: string | null,
): SecondFactorRequirement {
  const [requirement, setRequirement] =
    React.useState<RequirementForToken | null>(null);

  React.useEffect(() => {
    if (!accessToken) return;

    let isActive = true;
    const settle = (isRequired: boolean): void => {
      if (isActive) setRequirement({ token: accessToken, isRequired });
    };

    isSecondFactorRequired().then(settle, () => settle(false));

    return () => {
      isActive = false;
    };
  }, [accessToken]);

  const current =
    accessToken && requirement?.token === accessToken ? requirement : null;

  return {
    isKnown: !accessToken || current !== null,
    isRequired: current?.isRequired ?? false,
  };
}
