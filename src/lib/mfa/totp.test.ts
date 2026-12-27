import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  confirmTotpEnrolment,
  removeTotpFactors,
  startTotpEnrolment,
  type TotpEnrolment,
  verifyTotpChallenge,
} from "@/lib/mfa/totp";
import { calls, factors, mfa, resetMfa } from "@/test/mfa";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/mfa")).mfaSupabaseModule,
);

beforeEach(resetMfa);

const PENDING: TotpEnrolment = {
  factorId: "new-factor",
  qrCode: "",
  secret: "S",
  replaces: ["in-use"],
};

const svg = '<?xml version="1.0"?>\n<svg fill="#000000"><rect /></svg>\n';

function decode(url: string): string {
  return atob(url.slice("data:image/svg+xml;base64,".length));
}

function enrolsWithQrCode(qrCode: string): void {
  mfa.enroll.mockImplementationOnce(async () => ({
    data: { id: "new-factor", totp: { qr_code: qrCode, secret: "S" } },
    error: null,
  }));
}

describe("startTotpEnrolment", () => {
  it("gives each attempt a name of its own, since an unnamed second one is refused", async () => {
    await startTotpEnrolment();
    await startTotpEnrolment();

    const [first, second] = calls.enroll as { friendlyName: string }[];
    expect(first?.friendlyName).toMatch(/^Authenticator app · /);
    expect(first?.friendlyName).not.toBe(second?.friendlyName);
  });

  it("repairs the unusable data URL supabase-js builds", async () => {
    enrolsWithQrCode(`data:image/svg+xml;utf-8,${svg}`);

    const { qrCode } = await startTotpEnrolment();

    expect(qrCode.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(decode(qrCode)).toBe(svg);
  });

  it("wraps bare markup, which is what the REST API returns", async () => {
    enrolsWithQrCode(svg);
    expect(decode((await startTotpEnrolment()).qrCode)).toBe(svg);
  });

  it("leaves a well-formed data URL alone", async () => {
    const url = "data:image/svg+xml;base64,PHN2Zy8+";
    enrolsWithQrCode(url);
    expect((await startTotpEnrolment()).qrCode).toBe(url);
  });

  it("clears the litter an abandoned attempt left behind", async () => {
    factors.push({
      id: "half-done",
      factor_type: "totp",
      status: "unverified",
    });

    await startTotpEnrolment();

    expect(calls.unenroll).toEqual(["half-done"]);
  });

  it("keeps a verified app, and reports it as replaced once the new one works", async () => {
    factors.push(
      { id: "in-use", factor_type: "totp", status: "verified" },
      { id: "key", factor_type: "webauthn", status: "verified" },
    );

    const enrolment = await startTotpEnrolment();

    expect(calls.unenroll).toEqual([]);
    expect(enrolment.replaces).toEqual(["in-use"]);
  });

  it("passes on a refused enrolment", async () => {
    mfa.enroll.mockResolvedValueOnce({
      data: null,
      error: new Error("too many factors"),
    });
    await expect(startTotpEnrolment()).rejects.toThrow("too many factors");
  });

  it("keeps going when an abandoned factor will not go away", async () => {
    factors.push({ id: "litter", factor_type: "totp", status: "unverified" });
    mfa.unenroll.mockResolvedValueOnce({
      data: null,
      error: new Error("stuck"),
    });

    await expect(startTotpEnrolment()).resolves.toMatchObject({
      factorId: "new-factor",
    });
  });
});

describe("confirmTotpEnrolment", () => {
  it("retires the old app only after the new one is verified", async () => {
    const order: string[] = [];
    mfa.challengeAndVerify.mockImplementationOnce(async () => {
      order.push("verify");
      return { data: {}, error: null };
    });
    mfa.unenroll.mockImplementationOnce(async ({ factorId }) => {
      order.push(`unenroll:${factorId}`);
      return { data: {}, error: null };
    });

    await confirmTotpEnrolment(PENDING, " 123456 ");

    expect(order).toEqual(["verify", "unenroll:in-use"]);
    expect(mfa.challengeAndVerify).toHaveBeenCalledWith({
      factorId: "new-factor",
      code: "123456",
    });
  });

  it("keeps the old app when the code is wrong", async () => {
    mfa.challengeAndVerify.mockResolvedValueOnce({
      data: null,
      error: new Error("invalid code"),
    });

    await expect(confirmTotpEnrolment(PENDING, "000000")).rejects.toThrow();
    expect(calls.unenroll).toEqual([]);
  });
});

describe("verifyTotpChallenge", () => {
  it("answers the challenge of the factor given, with the code trimmed", async () => {
    await verifyTotpChallenge("app", " 123456 ");

    expect(mfa.challengeAndVerify).toHaveBeenCalledWith({
      factorId: "app",
      code: "123456",
    });
  });

  it("passes on a code that was not accepted", async () => {
    mfa.challengeAndVerify.mockResolvedValueOnce({
      data: null,
      error: new Error("invalid code"),
    });

    await expect(verifyTotpChallenge("app", "000000")).rejects.toThrow(
      "invalid code",
    );
  });
});

describe("removeTotpFactors", () => {
  it("removes every verified app, and nothing else", async () => {
    factors.push(
      { id: "one", factor_type: "totp", status: "verified" },
      { id: "two", factor_type: "totp", status: "verified" },
      { id: "key", factor_type: "webauthn", status: "verified" },
    );

    await removeTotpFactors();

    expect(calls.unenroll).toEqual(["one", "two"]);
  });

  it("stops at the first app that refuses to go", async () => {
    factors.push(
      { id: "one", factor_type: "totp", status: "verified" },
      { id: "two", factor_type: "totp", status: "verified" },
    );
    mfa.unenroll.mockResolvedValueOnce({
      data: null,
      error: new Error("refused"),
    });

    await expect(removeTotpFactors()).rejects.toThrow("refused");
    expect(mfa.unenroll).toHaveBeenCalledTimes(1);
  });
});
