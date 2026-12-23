import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") entries.set(name, value);
    else for (const entry of flatten(value, name)) entries.set(...entry);
  }
  return entries;
}

function placeholders(message: string): string[] {
  const names = new Set<string>();
  for (const match of message.matchAll(/[{<]\/?\s*([a-zA-Z]+)/g)) {
    names.add(match[1]);
  }
  for (const word of ["plural", "one", "other", "select"]) names.delete(word);
  return [...names].sort();
}

const english = flatten(en as Tree);
const french = flatten(fr as Tree);

describe("the message files", () => {
  it("have exactly the same keys in English and in French", () => {
    expect([...french.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it("use the same variables and tags in both languages", () => {
    for (const [key, message] of english) {
      expect(placeholders(french.get(key) ?? ""), key).toEqual(
        placeholders(message),
      );
    }
  });

  it("leave no message empty", () => {
    for (const [key, message] of [...english, ...french]) {
      expect(message.trim(), key).not.toBe("");
    }
  });
});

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
