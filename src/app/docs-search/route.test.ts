import { describe, expect, it, vi } from "vitest";

import { dynamic, GET } from "@/app/docs-search/route";
import { docsSearch } from "@/features/docs/lib/docs-search";

vi.mock("@/features/docs/lib/docs-search", () => ({
  docsSearch: { staticGET: vi.fn() },
}));

describe("the search index route", () => {
  it("is written once, at build time, from the documentation", () => {
    expect(dynamic).toBe("force-static");
    expect(GET).toBe(docsSearch.staticGET);
  });
});
