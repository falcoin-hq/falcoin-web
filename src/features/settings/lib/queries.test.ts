import { describe, expect, it, vi } from "vitest";

import { fetchCurrencies } from "@/features/settings/lib/queries";
import { currency } from "@/test/fixtures";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const refused = { data: null, error: new Error("refused") };

describe("fetchCurrencies", () => {
  it("pages past the row limit until a short page comes back", async () => {
    const full = Array.from({ length: 1000 }, (_, index) =>
      currency({ id: index, key: `C${index}`, kind: "fiat" }),
    );
    respond("currencies", (query) => {
      const [, from] = hasStep(query, "range") ?? [];
      return {
        data:
          from === 0 ? full : [currency({ id: 1000, key: "X", kind: "fiat" })],
        error: null,
      };
    });

    await expect(fetchCurrencies()).resolves.toHaveLength(1001);
    expect(
      queriesOn("currencies").map((query) => hasStep(query, "range")),
    ).toEqual([
      ["range", 0, 999],
      ["range", 1000, 1999],
    ]);
  });

  it("stops at a page that comes back empty-handed", async () => {
    respond("currencies", { data: null, error: null });
    await expect(fetchCurrencies()).resolves.toEqual([]);
  });

  it("refuses a row of an unexpected shape", async () => {
    respond("currencies", { data: [{ id: "one" }], error: null });
    await expect(fetchCurrencies()).rejects.toThrow();
  });

  it("throws what the database refused", async () => {
    respond("currencies", refused);
    await expect(fetchCurrencies()).rejects.toThrow("refused");
  });
});
