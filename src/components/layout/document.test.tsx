import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Document } from "@/components/layout/document";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "font-sans" }),
  Geist_Mono: () => ({ variable: "font-mono" }),
}));
vi.mock("@/components/layout/local-environment-outline", () => ({
  LocalEnvironmentOutline: () => null,
}));
vi.mock("@/components/ui/sonner", () => ({ Toaster: () => null }));

describe("Document", () => {
  it("tags the page with its language and carries the fonts", () => {
    const html = renderToStaticMarkup(
      <Document lang="fr">
        <main>contenu</main>
      </Document>,
    );

    expect(html).toMatch(/^<html lang="fr" class="font-sans font-mono/);
    expect(html).toContain("<main>contenu</main>");
  });
});
