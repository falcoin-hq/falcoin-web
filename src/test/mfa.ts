/*
 * A stand-in for supabase.auth.mfa that keeps a list of factors, for the
 * tests of src/lib/mfa/. Tests mock "@/lib/supabase" with mfaSupabaseModule
 * and call resetMfa() before each test.
 */
import { vi } from "vitest";

type FakeFactor = { id: string; factor_type: string; status: string };
type Answer = { data: unknown; error: Error | null };

export const factors: FakeFactor[] = [];

export const calls = { enroll: [] as unknown[], unenroll: [] as string[] };

export const mfa = {
  getAuthenticatorAssuranceLevel: vi.fn(async (): Promise<Answer> => ({
    data: { currentLevel: "aal1", nextLevel: "aal1" },
    error: null,
  })),
  listFactors: vi.fn(async (): Promise<Answer> => ({
    data: { all: [...factors] },
    error: null,
  })),
  enroll: vi.fn(async (options: unknown): Promise<Answer> => {
    calls.enroll.push(options);
    return {
      data: {
        id: "new-factor",
        totp: { qr_code: "data:image/svg+xml,x", secret: "S" },
      },
      error: null,
    };
  }),
  challengeAndVerify: vi.fn(async (): Promise<Answer> => ({
    data: {},
    error: null,
  })),
  unenroll: vi.fn(
    async ({ factorId }: { factorId: string }): Promise<Answer> => {
      calls.unenroll.push(factorId);
      return { data: {}, error: null };
    },
  ),
  webauthn: {
    register: vi.fn(async (): Promise<Answer> => ({ data: {}, error: null })),
    authenticate: vi.fn(async (): Promise<Answer> => ({
      data: {},
      error: null,
    })),
  },
};

export const mfaSupabaseModule = {
  getSupabase: (): { auth: { mfa: typeof mfa } } => ({ auth: { mfa } }),
};

export function resetMfa(): void {
  factors.length = 0;
  calls.enroll.length = 0;
  calls.unenroll.length = 0;
}
