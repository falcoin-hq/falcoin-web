import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const DOCS = path.join(process.cwd(), "docs");

describe("the public documents", () => {
  it("exist in both languages", () => {
    expect(readdirSync(path.join(DOCS, "fr")).sort()).toEqual(
      readdirSync(path.join(DOCS, "en")).sort(),
    );
  });

  it("link to each other within their own language", () => {
    for (const locale of ["en", "fr"]) {
      for (const file of readdirSync(path.join(DOCS, locale))) {
        const text = readFileSync(path.join(DOCS, locale, file), "utf8");
        for (const [, target] of text.matchAll(/\]\((\.\.\/[^)]+)\)/g)) {
          expect(target, `${locale}/${file}`).toMatch(/^\.\.\/[a-z]+\/$/);
        }
      }
    }
  });
});

const APP = path.join(process.cwd(), "src", "app");

function routeSegments(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [
      entry.name,
      ...routeSegments(path.join(directory, entry.name)),
    ]);
}

describe("the routes", () => {
  it("never name an app page like a language code", () => {
    const offenders = routeSegments(APP).filter((segment) =>
      /^[a-z]{2}$/.test(segment),
    );
    expect(offenders).toEqual([]);
  });
});
