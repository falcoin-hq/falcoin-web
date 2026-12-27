import { describe, expect, it } from "vitest";

import { Constants } from "@/lib/database.types";

describe("the generated database types", () => {
  it("carry the constants of the public schema, for code that needs their values", () => {
    expect(Constants).toHaveProperty("public");
  });
});
