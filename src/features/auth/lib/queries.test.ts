import { describe, expect, it, vi } from "vitest";

import { fetchOwnProfile } from "@/features/auth/lib/queries";
import { profile } from "@/test/fixtures";
import { hasStep, queriesOn, respond } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

describe("fetchOwnProfile", () => {
  it("reads the profile of the account, only the columns the app uses", async () => {
    respond("profiles", {
      data: { ...profile(), last_ip: "203.0.113.4" },
      error: null,
    });

    await expect(fetchOwnProfile("user-1")).resolves.toEqual(profile());
    const [query] = queriesOn("profiles");
    expect(query && hasStep(query, "eq")).toEqual(["eq", "id", "user-1"]);
    expect(query && hasStep(query, "select")?.[1]).not.toContain("last_ip");
  });

  it("answers nothing when the row cannot be read", async () => {
    respond("profiles", { data: null, error: null });
    await expect(fetchOwnProfile("user-1")).resolves.toBeNull();
  });

  it("throws what the database refused, or a row of another shape", async () => {
    respond("profiles", { data: null, error: new Error("refused") });
    await expect(fetchOwnProfile("user-1")).rejects.toThrow("refused");

    respond("profiles", { data: { id: "user-1" }, error: null });
    await expect(fetchOwnProfile("user-1")).rejects.toThrow();
  });
});
