"use client";

import { type ListResult, useList } from "@/hooks/use-list";
import { listVerifiedFactors, type SecondFactor } from "@/lib/mfa/factors";

export function useVerifiedFactors(): ListResult<SecondFactor> {
  return useList(listVerifiedFactors);
}
