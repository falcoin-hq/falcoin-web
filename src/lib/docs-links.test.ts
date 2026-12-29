// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import Slugger from "github-slugger";
import { describe, expect, it } from "vitest";

import { LOCALES } from "@/i18n/locales";
import {
  buildDocsHref,
  DOCS_TOPICS,
  type DocsTarget,
  findTopicOfAppPath,
} from "@/lib/docs-links";

function fileOf(locale: string, page: string): string {
  return path.join("docs", locale, `${page === "" ? "index" : page}.md`);
}

function englishSectionsOf(page: string): string[] {
  const slugger = new Slugger();
  return readFileSync(fileOf("en", page), "utf8")
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => slugger.slug(line.replace(/^#{1,6} /, "")));
}

const TARGETS: [string, DocsTarget][] = Object.entries(DOCS_TOPICS);

describe("the links from the app to the documentation", () => {
  it.each(TARGETS)(
    "point %s to a page written in every language",
    (_, target) => {
      for (const locale of LOCALES) {
        expect(existsSync(fileOf(locale, target.page))).toBe(true);
      }
    },
  );

  it.each(TARGETS)(
    "point %s to a section of that page, when it names one",
    (_, target) => {
      if (target.section === undefined) return;
      expect(englishSectionsOf(target.page)).toContain(target.section);
    },
  );

  it("builds the address of a page, and of a section, in the reader's language", () => {
    expect(buildDocsHref("fr", "home")).toBe("/fr/docs/");
    expect(buildDocsHref("en", "privacy")).toBe("/en/docs/privacy/");
    expect(buildDocsHref("fr", "signIn")).toBe(
      "/fr/docs/security/#choosing-how-to-sign-in",
    );
  });

  it("finds the page explaining each screen of the app, with or without its final slash", () => {
    expect(findTopicOfAppPath("/settings/")).toBe("security");
    expect(findTopicOfAppPath("/login")).toBe("signIn");
    expect(findTopicOfAppPath("/start/password/")).toBe("signIn");
    expect(findTopicOfAppPath("/home/")).toBe("home");
    expect(findTopicOfAppPath("/somewhere/else/")).toBe("home");
  });
});
