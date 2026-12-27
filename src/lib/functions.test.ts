import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { invokeFunction } from "@/lib/functions";
import { fakeSupabase } from "@/test/supabase";

vi.mock(
  "@/lib/supabase",
  async () => (await import("@/test/supabase")).supabaseModule,
);

const CALL = {
  name: "delete-account",
  body: { username: "Ada" },
  schema: z.object({ user_id: z.string() }),
};

describe("invokeFunction", () => {
  it("posts the body and hands back the parsed answer", async () => {
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: { user_id: "user-1", extra: true },
      error: null,
    });

    await expect(invokeFunction(CALL)).resolves.toEqual({ user_id: "user-1" });
    expect(fakeSupabase.functions.invoke).toHaveBeenCalledWith(
      "delete-account",
      { body: { username: "Ada" } },
    );
  });

  it("refuses an answer of another shape", async () => {
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: { deleted: true },
      error: null,
    });

    await expect(invokeFunction(CALL)).rejects.toThrow();
  });

  it("passes on the error of a refused call", async () => {
    const refusal = new Error("non-2xx");
    fakeSupabase.functions.invoke.mockResolvedValueOnce({
      data: null,
      error: refusal,
    });

    await expect(invokeFunction(CALL)).rejects.toBe(refusal);
  });
});
