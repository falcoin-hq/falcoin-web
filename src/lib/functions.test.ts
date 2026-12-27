import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { FunctionError, invokeFunction } from "@/lib/functions";
import { z } from "@/lib/zod";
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

function failsWith(error: unknown): void {
  fakeSupabase.functions.invoke.mockResolvedValueOnce({ data: null, error });
}

function answer(body: string, status: number): Response {
  return new Response(body, { status });
}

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

  it("throws the code the function refused with", async () => {
    failsWith(
      new FunctionsHttpError(
        answer(JSON.stringify({ error: "users.usernameMismatch" }), 400),
      ),
    );

    const refusal = await invokeFunction(CALL).catch((error: unknown) => error);

    expect(refusal).toBeInstanceOf(FunctionError);
    expect(refusal).toMatchObject({ code: "users.usernameMismatch" });
  });

  it("throws the status of a reply that carries no code", async () => {
    failsWith(new FunctionsRelayError(answer("<html>Bad gateway</html>", 502)));
    await expect(invokeFunction(CALL)).rejects.toMatchObject({
      code: "http.502",
    });

    failsWith(
      new FunctionsHttpError(answer(JSON.stringify({ error: "" }), 500)),
    );
    await expect(invokeFunction(CALL)).rejects.toMatchObject({
      code: "http.500",
    });
  });

  it("throws a network failure when no answer came back", async () => {
    failsWith(new FunctionsFetchError(new TypeError("Failed to fetch")));

    await expect(invokeFunction(CALL)).rejects.toBeInstanceOf(TypeError);
  });

  it("passes on an error that is not a function error", async () => {
    const unexpected = new Error("unexpected");
    failsWith(unexpected);

    await expect(invokeFunction(CALL)).rejects.toBe(unexpected);
  });
});
