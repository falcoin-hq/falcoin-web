/*
 * Compares the English and French documentation file by file and block by
 * block: the same pages and meta files, the same frontmatter keys, and in
 * each page the same blocks in the same order. Code blocks are identical,
 * link targets too apart from the language segment, and no heading or
 * paragraph of three words or more is left in English unless the list of
 * identical texts names it. Returns the problems.
 */
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;
const FRONTMATTER_KEY = /^([A-Za-z][\w-]*):/;
const CONTAINERS = new Set([
  "list",
  "listItem",
  "blockquote",
  "table",
  "tableRow",
]);
const INLINE_MARKS = new Set(["link", "image", "inlineCode"]);
const PROSE = new Set(["heading", "paragraph"]);
const MINIMUM_WORDS = 3;

const parser = unified().use(remarkParse).use(remarkGfm);

export function splitFrontmatter(source) {
  const match = FRONTMATTER.exec(source);
  if (!match) return { keys: [], body: source, offset: 0 };
  const keys = match[1]
    .split("\n")
    .map((line) => FRONTMATTER_KEY.exec(line)?.[1])
    .filter((key) => key !== undefined);
  return {
    keys,
    body: source.slice(match[0].length),
    offset: match[0].split("\n").length - 1,
  };
}

function withoutLocale(url, locale) {
  return url.replace(new RegExp(`^/${locale}(?=/|$)`), "/<locale>");
}

function markOf(node, locale) {
  if (node.type === "inlineCode") return "inlineCode";
  return `${node.type}:${withoutLocale(node.url, locale)}`;
}

function marksOf(node, locale) {
  const marks = [];
  const visit = (child) => {
    if (INLINE_MARKS.has(child.type)) marks.push(markOf(child, locale));
    for (const grandchild of child.children ?? []) visit(grandchild);
  };
  for (const child of node.children ?? []) visit(child);
  return marks;
}

function describeBlock(node) {
  if (node.type === "heading") return `heading ${node.depth}`;
  if (node.type === "code") return `code ${node.lang ?? ""}\n${node.value}`;
  if (node.type === "list")
    return `list ${node.ordered ? "ordered" : "bullet"}`;
  return node.type;
}

export function blocksOf(markdown, locale, offset = 0) {
  const blocks = [];
  const walk = (node) => {
    blocks.push({
      shape: describeBlock(node),
      marks: CONTAINERS.has(node.type) ? [] : marksOf(node, locale),
      line: node.position.start.line + offset,
      text: PROSE.has(node.type) ? toString(node) : "",
    });
    if (CONTAINERS.has(node.type)) node.children.forEach(walk);
  };
  parser.parse(markdown).children.forEach(walk);
  return blocks;
}

function describePlace(block) {
  if (block === undefined) return "line end: nothing";
  return `line ${block.line}: ${block.shape}`;
}

function isUntranslated(enBlock, frBlock) {
  return (
    enBlock.text !== "" &&
    enBlock.text === frBlock.text &&
    enBlock.text.split(/\s+/).length >= MINIMUM_WORDS
  );
}

function compareBlocks(file, enBlocks, frBlocks, identical) {
  const problems = [];
  const length = Math.max(enBlocks.length, frBlocks.length);
  for (let index = 0; index < length; index += 1) {
    const enBlock = enBlocks[index];
    const frBlock = frBlocks[index];
    if (
      enBlock?.shape !== frBlock?.shape ||
      enBlock?.marks.join() !== frBlock?.marks.join()
    ) {
      return [
        `${file}: block ${index + 1} differs (en ${describePlace(enBlock)}; fr ${describePlace(frBlock)})`,
      ];
    }
    if (!isUntranslated(enBlock, frBlock)) continue;
    if (identical.has(enBlock.text)) identical.delete(enBlock.text);
    else
      problems.push(
        `${file}: block ${index + 1} is the same in both languages (fr line ${frBlock.line}): ${enBlock.text}`,
      );
  }
  return problems;
}

function comparePages(file, english, french, identical) {
  const en = splitFrontmatter(english);
  const fr = splitFrontmatter(french);
  if (en.keys.join() !== fr.keys.join()) {
    return [
      `${file}: frontmatter keys differ (en: ${en.keys.join(", ")}; fr: ${fr.keys.join(", ")})`,
    ];
  }

  return compareBlocks(
    file,
    blocksOf(en.body, "en", en.offset),
    blocksOf(fr.body, "fr", fr.offset),
    identical,
  );
}

export function checkDocsParity({ english, french, identical = [] }) {
  const problems = [];
  const unused = new Set(identical);
  const files = new Set([...Object.keys(english), ...Object.keys(french)]);

  for (const file of [...files].sort()) {
    if (!(file in french)) problems.push(`${file}: missing in French`);
    else if (!(file in english)) problems.push(`${file}: missing in English`);
    else if (file.endsWith(".md"))
      problems.push(...comparePages(file, english[file], french[file], unused));
    else if (english[file] !== french[file])
      problems.push(`${file}: differs between English and French`);
  }

  for (const text of unused) {
    problems.push(`identical.json: no page holds "${text}" in both languages`);
  }
  return problems;
}
