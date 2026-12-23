import * as React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/components/auth/auth-provider";
import { useRates } from "@/hooks/use-rates";
import { BITCOIN, EUR, USD, profile, quote } from "@/test/fixtures";
import { authValue } from "@/test/render";
import { respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

function renderRates(overrides: Parameters<typeof authValue>[0] = {}) {
  const value = authValue(overrides);
  return renderHook(() => useRates(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    ),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useRates", () => {
  it("converts into the base currency of the profile", async () => {
    respond("currency_quotes", {
      data: [
        quote(EUR, 1.1, "2026-10-02T16:00:00Z"),
        quote(USD, 1, "2026-10-02T16:00:00Z"),
        quote(BITCOIN, 60_000, "2026-10-04T09:00:00Z"),
      ],
      error: null,
    });

    const { result } = renderRates({
      profile: profile({ base_currency_id: USD.id }),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.base).toBe(USD.id);
    expect(result.current.baseCurrency).toMatchObject({ key: "USD" });
    expect(result.current.rates.get(BITCOIN.id)).toBe(60_000);
    expect(result.current.refreshed.fiat?.toISOString()).toBe(
      "2026-10-02T16:00:00.000Z",
    );
    expect(result.current.quotedAt.get(BITCOIN.id)?.toISOString()).toBe(
      "2026-10-04T09:00:00.000Z",
    );
    expect(result.current.staleAfter.get(EUR.id)).toBeInstanceOf(Date);
    expect(result.current.error).toBeNull();
  });

  it("falls back on the euro until the profile is known", async () => {
    respond("currency_quotes", { data: [quote(EUR, 1.1)], error: null });

    const { result } = renderRates({ profile: null });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.base).toBe(EUR.id);
  });

  it("has no base at all before any quote arrives", () => {
    const { result } = renderRates({ profile: null });

    expect(result.current.base).toBe(0);
    expect(result.current.baseCurrency).toBeNull();
  });

  it("says why the rates are missing when they cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond("currency_quotes", { data: null, error: new Error("offline") });

    const { result } = renderRates();
    await waitFor(() =>
      expect(result.current.error).toEqual(new Error("offline")),
    );

    expect(result.current.loading).toBe(false);
    expect(result.current.rates.size).toBe(0);
  });

  it("drops an answer that arrives after unmounting", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let call = 0;
    respond("currency_quotes", () =>
      call++ === 0
        ? { data: [quote(EUR, 1.1)], error: null }
        : { data: null, error: new Error("late") },
    );
    const kept = renderRates();
    kept.unmount();
    const failed = renderRates();
    failed.unmount();

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(kept.result.current.loading).toBe(true);
    expect(failed.result.current.error).toBeNull();
  });
});
