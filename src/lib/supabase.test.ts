import { afterEach, describe, expect, it, vi } from "vitest";

const createClient = vi.fn((url: string, key: string, options: unknown) => ({
  url,
  key,
  options,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: (url: string, key: string, options: unknown) =>
    createClient(url, key, options),
}));

async function loadWith(url?: string, key?: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", key);
  return import("@/lib/supabase");
}

afterEach(() => {
  vi.unstubAllEnvs();
  createClient.mockClear();
});

describe("the Supabase client", () => {
  it("is configured once both public variables are set", async () => {
    const supabase = await loadWith("https://project.supabase.co", "sb_key");
    expect(supabase.isSupabaseConfigured()).toBe(true);
  });

  it("is not configured when either one is missing", async () => {
    expect(
      (await loadWith("https://project.supabase.co")).isSupabaseConfigured(),
    ).toBe(false);
    expect((await loadWith(undefined, "sb_key")).isSupabaseConfigured()).toBe(
      false,
    );
  });

  it("refuses to start without its configuration, and says what to set", async () => {
    const supabase = await loadWith();
    expect(() => supabase.getSupabase()).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it("is created once, with a persisted PKCE session read from the URL", async () => {
    const supabase = await loadWith("https://project.supabase.co", "sb_key");

    const first = supabase.getSupabase();
    expect(supabase.getSupabase()).toBe(first);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "sb_key",
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce",
        },
      },
    );
  });
});
