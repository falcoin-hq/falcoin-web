// @vitest-environment node
import { describe, expect, it } from "vitest";

import { docsSearch } from "@/features/docs/lib/docs-search";

describe("the search index of the documentation", () => {
  it("is exported whole, with the pages of both languages, for the browser to search", async () => {
    const response = await docsSearch.staticGET();
    const exported = JSON.stringify(await response.json());

    expect(exported).toContain("/en/docs/security");
    expect(exported).toContain("/fr/docs/security");
  });

  it("finds a page from a word of its text, in the language asked", async () => {
    const results = await docsSearch.search("alias", { locale: "en" });

    expect(results.map((result) => result.url)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^\/en\/docs\/security/)]),
    );
  });
});
