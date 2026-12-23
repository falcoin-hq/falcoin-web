import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  assuranceState,
  confirmEnrolment,
  disableTotp,
  startEnrolment,
  verifyChallenge,
} from "@/lib/mfa";

const factors: { id: string; factor_type: string; status: string }[] = [];
const calls = { enroll: [] as unknown[], unenroll: [] as string[] };

const mfa = {
  getAuthenticatorAssuranceLevel: vi.fn(
    async (): Promise<{
      data: { currentLevel: string | null; nextLevel: string | null };
      error: Error | null;
    }> => ({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    }),
  ),
  listFactors: vi.fn(
    async (): Promise<{
      data: { all?: typeof factors };
      error: Error | null;
    }> => ({
      data: { all: [...factors] },
      error: null,
    }),
  ),
  enroll: vi.fn(
    async (
      options: unknown,
    ): Promise<{
      data: unknown;
      error: Error | null;
    }> => {
      calls.enroll.push(options);
      return {
        data: {
          id: "new-factor",
          totp: { qr_code: "data:image/svg+xml,x", secret: "S" },
        },
        error: null,
      };
    },
  ),
  challengeAndVerify: vi.fn(
    async (): Promise<{ data: unknown; error: Error | null }> => ({
      data: {},
      error: null,
    }),
  ),
  unenroll: vi.fn(
    async ({
      factorId,
    }: {
      factorId: string;
    }): Promise<{ data: unknown; error: Error | null }> => {
      calls.unenroll.push(factorId);
      return { data: {}, error: null };
    },
  ),
};

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({ auth: { mfa } }),
}));

beforeEach(() => {
  factors.length = 0;
  calls.enroll.length = 0;
  calls.unenroll.length = 0;
  vi.clearAllMocks();
});

describe("startEnrolment", () => {
  it("names the factor, because an unnamed second one is refused", async () => {
    await startEnrolment();

    const [options] = calls.enroll as { friendlyName?: string }[];
    expect(options.friendlyName).toBeTruthy();
  });

  it("gives each attempt a different name", async () => {
    await startEnrolment();
    await startEnrolment();

    const [first, second] = calls.enroll as { friendlyName?: string }[];
    expect(first.friendlyName).not.toBe(second.friendlyName);
  });

  const svg = '<?xml version="1.0"?>\n<svg fill="#000000"><rect /></svg>\n';
  const decode = (url: string) =>
    atob(url.slice("data:image/svg+xml;base64,".length));

  it("repairs the unusable data URL supabase-js builds", async () => {
    mfa.enroll.mockImplementationOnce(async () => ({
      data: {
        id: "new-factor",
        totp: { qr_code: `data:image/svg+xml;utf-8,${svg}`, secret: "S" },
      },
      error: null,
    }));

    const { qrCode } = await startEnrolment();

    expect(qrCode.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(decode(qrCode)).toBe(svg);
  });

  it("wraps bare markup, which is what the REST API returns", async () => {
    mfa.enroll.mockImplementationOnce(async () => ({
      data: { id: "new-factor", totp: { qr_code: svg, secret: "S" } },
      error: null,
    }));

    expect(decode((await startEnrolment()).qrCode)).toBe(svg);
  });

  it("leaves a well-formed data URL alone", async () => {
    const url = "data:image/svg+xml;base64,PHN2Zy8+";

    mfa.enroll.mockImplementationOnce(async () => ({
      data: { id: "new-factor", totp: { qr_code: url, secret: "S" } },
      error: null,
    }));

    expect((await startEnrolment()).qrCode).toBe(url);
  });

  it("clears the litter an abandoned attempt left behind", async () => {
    factors.push({
      id: "half-done",
      factor_type: "totp",
      status: "unverified",
    });

    await startEnrolment();

    expect(calls.unenroll).toEqual(["half-done"]);
  });

  it("keeps a verified factor, and reports it as replaceable", async () => {
    factors.push({ id: "in-use", factor_type: "totp", status: "verified" });

    const enrolment = await startEnrolment();

    expect(calls.unenroll).toEqual([]);
    expect(enrolment.replaces).toEqual(["in-use"]);
  });
});

describe("confirmEnrolment", () => {
  it("retires the old factor only after the new one is verified", async () => {
    const order: string[] = [];
    mfa.challengeAndVerify.mockImplementationOnce(async () => {
      order.push("verify");
      return { data: {}, error: null };
    });
    mfa.unenroll.mockImplementationOnce(
      async ({ factorId }: { factorId: string }) => {
        order.push(`unenroll:${factorId}`);
        return { data: {}, error: null };
      },
    );

    await confirmEnrolment("new-factor", "123456", ["in-use"]);

    expect(order).toEqual(["verify", "unenroll:in-use"]);
  });

  it("keeps the old factor when the code is wrong", async () => {
    mfa.challengeAndVerify.mockImplementationOnce(async () => ({
      data: null,
      error: Object.assign(new Error("invalid code"), { name: "AuthApiError" }),
    }));

    await expect(
      confirmEnrolment("new-factor", "000000", ["in-use"]),
    ).rejects.toThrow();

    expect(calls.unenroll).toEqual([]);
  });
});

describe("assuranceState", () => {
  it("reports a challenge when the account asks for more than the session has", async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    await expect(assuranceState()).resolves.toEqual({
      current: "aal1",
      next: "aal2",
      challengeRequired: true,
    });
  });

  it("reports none for an account without a factor", async () => {
    await expect(assuranceState()).resolves.toMatchObject({
      challengeRequired: false,
    });
  });

  it("passes on a failure to read the level", async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({
      data: { currentLevel: null, nextLevel: null },
      error: new Error("bad token"),
    });

    await expect(assuranceState()).rejects.toThrow("bad token");
  });
});

describe("listing factors", () => {
  it("reads a missing list as no factor at all", async () => {
    mfa.listFactors.mockResolvedValueOnce({ data: {}, error: null });
    await expect(disableTotp()).resolves.toBeUndefined();
    expect(calls.unenroll).toEqual([]);
  });

  it("passes on a failure to list them", async () => {
    mfa.listFactors.mockResolvedValueOnce({
      data: {},
      error: new Error("offline"),
    });
    await expect(disableTotp()).rejects.toThrow("offline");
  });
});

describe("startEnrolment failures", () => {
  it("passes on a refused enrolment", async () => {
    mfa.enroll.mockResolvedValueOnce({
      data: null,
      error: new Error("too many factors"),
    });
    await expect(startEnrolment()).rejects.toThrow("too many factors");
  });

  it("keeps going when an abandoned factor will not go away", async () => {
    factors.push({ id: "litter", factor_type: "totp", status: "unverified" });
    mfa.unenroll.mockResolvedValueOnce({
      data: null,
      error: new Error("stuck"),
    });

    await expect(startEnrolment()).resolves.toMatchObject({
      factorId: "new-factor",
    });
  });
});

describe("verifyChallenge", () => {
  it("answers with the verified authenticator", async () => {
    factors.push(
      { id: "pending", factor_type: "totp", status: "unverified" },
      { id: "phone", factor_type: "phone", status: "verified" },
      { id: "app", factor_type: "totp", status: "verified" },
    );

    await verifyChallenge(" 123456 ");

    expect(mfa.challengeAndVerify).toHaveBeenCalledWith({
      factorId: "app",
      code: "123456",
    });
  });

  it("refuses when the account has no authenticator", async () => {
    await expect(verifyChallenge("123456")).rejects.toThrow(
      "This account has no authenticator app set up.",
    );
  });

  it("passes on a code that was not accepted", async () => {
    factors.push({ id: "app", factor_type: "totp", status: "verified" });
    mfa.challengeAndVerify.mockResolvedValueOnce({
      data: null,
      error: new Error("invalid code"),
    });

    await expect(verifyChallenge("000000")).rejects.toThrow("invalid code");
  });
});

describe("disableTotp", () => {
  it("removes every authenticator, and only those", async () => {
    factors.push(
      { id: "one", factor_type: "totp", status: "verified" },
      { id: "two", factor_type: "totp", status: "verified" },
      { id: "phone", factor_type: "phone", status: "verified" },
    );

    await disableTotp();

    expect(calls.unenroll).toEqual(["one", "two"]);
  });

  it("stops at the first factor that refuses to go", async () => {
    factors.push(
      { id: "one", factor_type: "totp", status: "verified" },
      { id: "two", factor_type: "totp", status: "verified" },
    );
    mfa.unenroll.mockResolvedValueOnce({
      data: null,
      error: new Error("refused"),
    });

    await expect(disableTotp()).rejects.toThrow("refused");
    expect(mfa.unenroll).toHaveBeenCalledTimes(1);
  });
});
