import { describe, expect, it } from "vitest";

import {
  DOCS_UI_LABELS,
  translateDocsUi,
} from "@/features/docs/lib/docs-ui-labels";

describe("the labels around the documentation", () => {
  it("give every label fumadocs-ui shows the text of its message", () => {
    const translations = translateDocsUi((name) => `text of ${name}`);

    expect(translations["Search(search trigger)"]).toBe(
      "text of searchTrigger",
    );
    expect(Object.keys(translations)).toHaveLength(
      Object.keys(DOCS_UI_LABELS).length,
    );
  });
});
