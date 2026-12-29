// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Root } from "mdast";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { describe, expect, it } from "vitest";

import {
  collectHeadings,
  findEnglishPath,
  remarkEnglishHeadingIds,
  slugHeadings,
} from "@/features/docs/lib/remark-english-heading-ids";

const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;

function docPath(locale: string, page: string): string {
  return path.join(process.cwd(), "docs", locale, `${page}.md`);
}

function parse(markdown: string): Root {
  return unified().use(remarkParse).parse(markdown.replace(FRONTMATTER, ""));
}

function runOn(locale: string, tree: Root): Root {
  const processor = unified().use(remarkParse).use(remarkEnglishHeadingIds);
  processor.runSync(tree, { path: docPath(locale, "security") });
  return tree;
}

function idsOf(tree: Root): unknown[] {
  return collectHeadings(tree).map((heading) => heading.data?.hProperties?.id);
}

describe("the IDs of the translated headings", () => {
  it("finds the English version of a page", () => {
    expect(findEnglishPath(docPath("fr", "privacy"))).toBe(
      docPath("en", "privacy"),
    );
  });

  it("slugs headings like GitHub, numbering the duplicates", () => {
    const tree = parse("# Keys\n\n## Keys\n\n### Your rights");
    expect(slugHeadings(collectHeadings(tree))).toEqual([
      "keys",
      "keys-1",
      "your-rights",
    ]);
  });

  it("gives a French page the IDs of its English headings", () => {
    const french = runOn(
      "fr",
      parse(readFileSync(docPath("fr", "security"), "utf8")),
    );
    const english = parse(readFileSync(docPath("en", "security"), "utf8"));

    expect(idsOf(french)).toEqual(slugHeadings(collectHeadings(english)));
    expect(idsOf(french)).toContain("choosing-how-to-sign-in");
  });

  it("leaves an English page to the default IDs", () => {
    const tree = parse("## Recommendations");
    expect(idsOf(runOn("en", tree))).toEqual([undefined]);
  });

  it("fails on a page whose headings do not line up with the English ones", () => {
    expect(() => runOn("fr", parse("## Une seule section"))).toThrow(
      /both versions of a page hold the same blocks/,
    );
  });
});
