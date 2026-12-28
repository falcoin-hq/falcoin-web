/*
 * What the sign-in and the settings both need to know about passkeys: whether
 * this page can use them at all, since browsers only offer WebAuthn on a
 * secure page, and whether a ceremony ended because the person dismissed the
 * browser's prompt, which deserves no error message.
 */
import { z } from "@/lib/zod";

const ceremonyErrorSchema = z
  .object({
    name: z.string().optional().catch(undefined),
    code: z.string().optional().catch(undefined),
  })
  .catch({});

export function canUsePasskeys(): boolean {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

export function isPasskeyPromptDismissed(error: unknown): boolean {
  const { name, code } = ceremonyErrorSchema.parse(error);

  return name === "NotAllowedError" || code === "ERROR_CEREMONY_ABORTED";
}
