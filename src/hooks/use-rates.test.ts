import { describe, expect, it } from "vitest";

import { newestByKind, staleAfterByCurrency } from "./use-rates";

const EUR = 1;
const HRK = 40;
const BITCOIN = 31;
const OLDCOIN = 900;

const quote = (
  currency_id: number,
  kind: "fiat" | "crypto",
  fetched_at: string,
) => ({ currency_id, fetched_at, currency: { kind } });

describe("newestByKind", () => {
  it("keeps fiat and crypto on their own clocks", () => {
    const newest = newestByKind([
      quote(EUR, "fiat", "2026-10-02T16:30:00Z"),
      quote(2, "fiat", "2026-10-02T16:30:00Z"),
      quote(BITCOIN, "crypto", "2026-10-04T09:55:00Z"),
      quote(32, "crypto", "2026-10-04T09:50:00Z"),
    ]);

    expect(newest.fiat?.toISOString()).toBe("2026-10-02T16:30:00.000Z");
    expect(newest.crypto?.toISOString()).toBe("2026-10-04T09:55:00.000Z");
  });

  it("answers null for a kind with no quote yet", () => {
    const newest = newestByKind([quote(EUR, "fiat", "2026-10-02T16:30:00Z")]);
    expect(newest.crypto).toBeNull();
    expect(newestByKind([]).fiat).toBeNull();
  });
});

describe("staleAfterByCurrency", () => {
  const rows = [
    quote(EUR, "fiat", "2026-10-02T16:30:00Z"),
    quote(HRK, "fiat", "2022-12-30T16:30:00Z"),
    quote(BITCOIN, "crypto", "2026-10-04T09:55:00Z"),
    quote(OLDCOIN, "crypto", "2026-09-27T10:00:00Z"),
  ];
  const staleAfter = staleAfterByCurrency(rows);

  it("compares a fiat rate with the newest fiat rate", () => {
    expect(staleAfter.get(EUR)?.toISOString()).toBe("2026-10-02T16:30:00.000Z");
  });

  it("still flags a fiat currency the ECB no longer publishes", () => {
    expect(new Date(rows[1].fetched_at) < staleAfter.get(HRK)!).toBe(true);
  });

  it("compares a crypto price with the newest crypto price", () => {
    expect(staleAfter.get(OLDCOIN)?.toISOString()).toBe(
      "2026-10-04T09:55:00.000Z",
    );
    expect(new Date(rows[3].fetched_at) < staleAfter.get(OLDCOIN)!).toBe(true);
  });

  it("gives no reference to a kind whose dates cannot be read", () => {
    const unreadable = staleAfterByCurrency([
      quote(BITCOIN, "crypto", "not a date"),
    ]);
    expect(unreadable.has(BITCOIN)).toBe(false);
  });
});
