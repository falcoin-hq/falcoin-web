import { describe, expect, it, vi } from "vitest";

import { reportCountry } from "@/features/auth/lib/repositories";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

describe("reportCountry", () => {
  it("writes the country on the own profile", async () => {
    await reportCountry("user-1", "FR");

    const [query] = queriesOn("profiles");
    expect(query && hasStep(query, "update")).toEqual([
      "update",
      { last_country: "FR" },
    ]);
    expect(query && hasStep(query, "eq")).toEqual(["eq", "id", "user-1"]);
  });

  it("throws what the database refused", async () => {
    respond("profiles", { data: null, error: new Error("refused") });
    await expect(reportCountry("user-1", "FR")).rejects.toThrow("refused");
  });
});
