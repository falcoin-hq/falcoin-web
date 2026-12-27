import { describe, expect, it, vi } from "vitest";

import { z } from "@/lib/zod";

describe("z", () => {
  it("runs without its JIT compiler", () => {
    expect(z.config().jitless).toBe(true);
  });

  it("parses objects without compiling code", () => {
    const compile = vi.spyOn(globalThis, "Function");

    const schema = z.object({ name: z.string() });

    expect(schema.parse({ name: "a" })).toEqual({ name: "a" });
    expect(compile).not.toHaveBeenCalled();
  });
});
