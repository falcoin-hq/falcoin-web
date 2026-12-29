/*
 * Gives each heading of a translated page the ID of the heading at the same
 * place in its English version, so that a link to a section of the
 * documentation works in every language. Both versions hold the same blocks
 * in the same order; a page whose headings do not line up fails the build.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import Slugger from "github-slugger";
import type { Heading, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import type { Plugin } from "unified";
import type { Node } from "unist";
import { visit } from "unist-util-visit";

const DOCS_DIRECTORY = "docs";
const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;
const REFERENCE_LOCALE = "en";

export function collectHeadings(tree: Node): Heading[] {
  const headings: Heading[] = [];
  visit(tree, "heading", (heading: Heading) => {
    headings.push(heading);
  });
  return headings;
}

export function findEnglishPath(
  filePath: string,
  root = process.cwd(),
): string {
  const docs = path.join(root, DOCS_DIRECTORY);
  const [, ...rest] = path.relative(docs, filePath).split(path.sep);
  return path.join(docs, REFERENCE_LOCALE, ...rest);
}

export function slugHeadings(headings: Heading[]): string[] {
  const slugger = new Slugger();
  return headings.map((heading) => slugger.slug(toString(heading)));
}

export const remarkEnglishHeadingIds: Plugin<[], Root> = function () {
  return (root, file): void => {
    const englishPath = findEnglishPath(file.path);
    if (englishPath === file.path) return;

    const english = this.parse(
      readFileSync(englishPath, "utf8").replace(FRONTMATTER, ""),
    );
    const ids = slugHeadings(collectHeadings(english));
    const headings = collectHeadings(root);

    if (headings.length !== ids.length) {
      throw new Error(
        `${file.path} has ${headings.length} headings and ${englishPath} ` +
          `${ids.length}: both versions of a page hold the same blocks.`,
      );
    }

    headings.forEach((heading, index) => {
      heading.data ??= {};
      heading.data.hProperties = {
        ...heading.data.hProperties,
        id: ids[index],
      };
    });
  };
};
