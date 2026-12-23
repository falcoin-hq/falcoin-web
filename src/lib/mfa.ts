/*
 * Two-factor authentication, TOTP only, as a thin layer over supabase.auth.mfa.
 *
 * Every enrolment first sweeps the unverified factors an abandoned attempt
 * leaves behind. Confirming retires the factors the new one replaces only
 * after it is verified, so a mistyped code never leaves an account without
 * one. GoTrue's QR code arrives as a malformed data URL and is rebuilt as
 * base64 so that an image can load it.
 */
import type { Factor } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase";

export type TotpEnrolment = {
  factorId: string;
  qrCode: string;
  secret: string;
  replaces: string[];
};

export type AssuranceLevel = "aal1" | "aal2";

export type AssuranceState = {
  current: AssuranceLevel | null;
  next: AssuranceLevel | null;
  challengeRequired: boolean;
};

export async function assuranceState(): Promise<AssuranceState> {
  const { data, error } =
    await getSupabase().auth.mfa.getAuthenticatorAssuranceLevel();

  if (error) throw error;

  const current = data.currentLevel as AssuranceLevel | null;
  const next = data.nextLevel as AssuranceLevel | null;

  return {
    current,
    next,
    challengeRequired: current === "aal1" && next === "aal2",
  };
}

export async function listFactors(): Promise<Factor[]> {
  const { data, error } = await getSupabase().auth.mfa.listFactors();

  if (error) throw error;

  return data.all ?? [];
}

export async function verifiedTotpFactors(): Promise<Factor[]> {
  const factors = await listFactors();

  return factors.filter(
    (factor) => factor.factor_type === "totp" && factor.status === "verified",
  );
}

function randomSuffix(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export async function startEnrolment(): Promise<TotpEnrolment> {
  await discardUnverifiedFactors();

  const replaces = (await verifiedTotpFactors()).map((factor) => factor.id);

  const { data, error } = await getSupabase().auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Authenticator app · ${new Date().toISOString()} ${randomSuffix()}`,
    issuer: window.location.hostname,
  });

  if (error) throw error;

  return {
    factorId: data.id,
    qrCode: qrCodeUrl(data.totp.qr_code),
    secret: data.totp.secret,
    replaces,
  };
}

const BROKEN_PREFIX = "data:image/svg+xml;utf-8,";

function qrCodeUrl(value: string): string {
  if (value.startsWith(BROKEN_PREFIX)) {
    return svgDataUrl(value.slice(BROKEN_PREFIX.length));
  }

  return value.startsWith("data:") ? value : svgDataUrl(value);
}

function svgDataUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);

  let binary = "";
  for (let at = 0; at < bytes.length; at += 8192) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
  }

  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export async function confirmEnrolment(
  factorId: string,
  code: string,
  replaces: string[] = [],
): Promise<void> {
  const { error } = await getSupabase().auth.mfa.challengeAndVerify({
    factorId,
    code: code.trim(),
  });

  if (error) throw error;

  for (const old of replaces) {
    await getSupabase().auth.mfa.unenroll({ factorId: old });
  }
}

export async function verifyChallenge(code: string): Promise<void> {
  const [factor] = await verifiedTotpFactors();

  if (!factor) {
    throw new Error("This account has no authenticator app set up.");
  }

  const { error } = await getSupabase().auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: code.trim(),
  });

  if (error) throw error;
}

export async function disableTotp(): Promise<void> {
  const factors = await listFactors();
  const totp = factors.filter((factor) => factor.factor_type === "totp");

  for (const factor of totp) {
    const { error } = await getSupabase().auth.mfa.unenroll({
      factorId: factor.id,
    });

    if (error) throw error;
  }
}

async function discardUnverifiedFactors(): Promise<void> {
  const factors = await listFactors();

  for (const factor of factors) {
    if (factor.status === "verified") continue;

    await getSupabase().auth.mfa.unenroll({ factorId: factor.id });
  }
}
