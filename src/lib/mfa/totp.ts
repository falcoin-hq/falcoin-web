/*
 * The authenticator app (TOTP) second factor, as a thin layer over
 * supabase.auth.mfa.
 *
 * Every enrolment first sweeps the unverified factors an abandoned attempt
 * leaves behind. Confirming retires the app it replaces only after the new
 * one is verified, so a mistyped code never leaves an account without one.
 * GoTrue's QR code arrives as a malformed data URL and is rebuilt as base64 so
 * that an image can load it.
 */
import {
  discardUnverifiedFactors,
  listVerifiedFactors,
  removeFactor,
} from "@/lib/mfa/factors";
import { getSupabase } from "@/lib/supabase";

export type TotpEnrolment = {
  factorId: string;
  qrCode: string;
  secret: string;
  replaces: string[];
};

const BROKEN_PREFIX = "data:image/svg+xml;utf-8,";

const CHUNK_SIZE = 8192;

function randomSuffix(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function svgDataUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);

  let binary = "";
  for (let at = 0; at < bytes.length; at += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK_SIZE));
  }

  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

function qrCodeUrl(value: string): string {
  if (value.startsWith(BROKEN_PREFIX)) {
    return svgDataUrl(value.slice(BROKEN_PREFIX.length));
  }

  return value.startsWith("data:") ? value : svgDataUrl(value);
}

async function verifiedTotpFactorIds(): Promise<string[]> {
  const factors = await listVerifiedFactors();

  return factors
    .filter((factor) => factor.factor_type === "totp")
    .map((factor) => factor.id);
}

export async function startTotpEnrolment(): Promise<TotpEnrolment> {
  await discardUnverifiedFactors();

  const replaces = await verifiedTotpFactorIds();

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

export async function confirmTotpEnrolment(
  enrolment: TotpEnrolment,
  code: string,
): Promise<void> {
  const { error } = await getSupabase().auth.mfa.challengeAndVerify({
    factorId: enrolment.factorId,
    code: code.trim(),
  });

  if (error) throw error;

  for (const replaced of enrolment.replaces) {
    await getSupabase().auth.mfa.unenroll({ factorId: replaced });
  }
}

export async function verifyTotpChallenge(
  factorId: string,
  code: string,
): Promise<void> {
  const { error } = await getSupabase().auth.mfa.challengeAndVerify({
    factorId,
    code: code.trim(),
  });

  if (error) throw error;
}

export async function removeTotpFactors(): Promise<void> {
  for (const factorId of await verifiedTotpFactorIds()) {
    await removeFactor(factorId);
  }
}
