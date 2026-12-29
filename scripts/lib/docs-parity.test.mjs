import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { blocksOf, checkDocsParity, splitFrontmatter } from "./docs-parity.mjs";
import { runDocsCheck } from "./run-docs-check.mjs";

const EN = `---
title: Security
description: What we protect.
---

## Keys

We never hold [your keys](/en/docs/keys/), see \`unlock\`.

- One
- Two

| Method | Advice |
| --- | --- |
| Email | Use an alias |

\`\`\`ts
const key = derive();
\`\`\`

> A quote.

1. First
`;

const FR = `---
title: Securite
description: Ce que nous protegeons.
---

## Cles

Nous ne detenons jamais [vos cles](/fr/docs/keys/), voir \`unlock\`.

- Un
- Deux

| Methode | Conseil |
| --- | --- |
| E-mail | Utilisez un alias |

\`\`\`ts
const key = derive();
\`\`\`

> Une citation.

1. Premier
`;

function check(english, french) {
  return checkDocsParity({ english, french });
}

describe("checkDocsParity", () => {
  it("accepts two versions holding the same blocks in the same order", () => {
    expect(
      check(
        { "security.md": EN, "meta.json": '{"pages":["security"]}' },
        { "security.md": FR, "meta.json": '{"pages":["security"]}' },
      ),
    ).toEqual([]);
  });

  it("reports a page or a file that exists in one language only", () => {
    expect(check({ "a.md": EN }, { "b.md": FR })).toEqual([
      "a.md: missing in French",
      "b.md: missing in English",
    ]);
  });

  it("reports a meta file that differs", () => {
    expect(
      check(
        { "meta.json": '{"pages":["a","b"]}' },
        { "meta.json": '{"pages":["b","a"]}' },
      ),
    ).toEqual(["meta.json: differs between English and French"]);
  });

  it("reports frontmatter keys that differ", () => {
    const french = FR.replace("description: Ce que nous protegeons.\n", "");
    expect(check({ "a.md": EN }, { "a.md": french })).toEqual([
      "a.md: frontmatter keys differ (en: title, description; fr: title)",
    ]);
  });

  it("reports a block missing in one language, with its line", () => {
    const french = FR.replace("- Un\n- Deux\n", "- Un\n");
    expect(check({ "a.md": EN }, { "a.md": french })).toEqual([
      "a.md: block 6 differs (en line 11: listItem; fr line 12: table)",
    ]);
  });

  it("reports a page that ends before the other", () => {
    const french = FR.replace("\n1. Premier\n", "\n");
    expect(check({ "a.md": EN }, { "a.md": french })).toEqual([
      "a.md: block 18 differs (en line 23: list ordered; fr line end: nothing)",
    ]);
  });

  it("reports a page that goes on after the other", () => {
    const english = EN.replace("\n1. First\n", "\n");
    expect(check({ "a.md": english }, { "a.md": FR })).toEqual([
      "a.md: block 18 differs (en line end: nothing; fr line 23: list ordered)",
    ]);
  });

  it("reports a code block that was translated", () => {
    const french = FR.replace("const key = derive();", "const cle = derive();");
    expect(check({ "a.md": EN }, { "a.md": french })[0]).toMatch(
      /^a\.md: block \d+ differs/,
    );
  });

  it("reports a link pointing elsewhere than the same page of the other language", () => {
    const french = FR.replace("/fr/docs/keys/", "/fr/docs/other/");
    expect(check({ "a.md": EN }, { "a.md": french })).toEqual([
      "a.md: block 2 differs (en line 8: paragraph; fr line 8: paragraph)",
    ]);
  });
});

describe("the texts left in English", () => {
  const english = "## Keys\n\nOpen the app now.\n\nFalcoin\n";

  it("reports a heading or paragraph of three words or more left the same", () => {
    expect(
      check({ "a.md": english }, { "a.md": english.replace("Keys", "Cles") }),
    ).toEqual([
      "a.md: block 2 is the same in both languages (fr line 3): Open the app now.",
    ]);
  });

  it("accepts the ones the list of identical texts names, and nothing else", () => {
    const french = english.replace("Keys", "Cles");
    expect(
      checkDocsParity({
        english: { "a.md": english },
        french: { "a.md": french },
        identical: ["Open the app now."],
      }),
    ).toEqual([]);
    expect(
      checkDocsParity({
        english: { "a.md": english },
        french: {
          "a.md": french.replace("Open the app now.", "Ouvrir l'app."),
        },
        identical: ["Open the app now."],
      }),
    ).toEqual([
      'identical.json: no page holds "Open the app now." in both languages',
    ]);
  });
});

describe("the blocks of a page", () => {
  it("read a page without frontmatter, and a code block without language", () => {
    expect(splitFrontmatter("# Title\n")).toEqual({
      keys: [],
      body: "# Title\n",
      offset: 0,
    });
    expect(blocksOf("```\nx\n```\n", "en")).toEqual([
      { shape: "code \nx", marks: [], line: 1, text: "" },
    ]);
  });

  it("note the images and links of a block, without the language segment", () => {
    expect(blocksOf("![A diagram](/diagram.svg) [home](/fr/)\n", "fr")).toEqual(
      [
        {
          shape: "paragraph",
          marks: ["image:/diagram.svg", "link:/<locale>/"],
          line: 1,
          text: "A diagram home",
        },
      ],
    );
  });
});

describe("runDocsCheck", () => {
  let directory;

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  function writeDocs(trees) {
    directory = mkdtempSync(path.join(tmpdir(), "docs-"));
    for (const [locale, files] of Object.entries(trees)) {
      for (const [name, content] of Object.entries(files)) {
        const file = path.join(directory, locale, name);
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, content);
      }
    }
  }

  it("passes on matching trees, nested folders included", () => {
    writeDocs({
      en: { "guides/keys.md": EN },
      fr: { "guides/keys.md": FR },
    });
    expect(runDocsCheck({ directory, report: () => {} })).toBe(0);
  });

  it("reads the list of identical texts next to the two trees", () => {
    const english = "Open the app now.\n";
    writeDocs({ en: { "a.md": english }, fr: { "a.md": english } });
    writeFileSync(
      path.join(directory, "identical.json"),
      JSON.stringify(["Open the app now."]),
    );
    expect(runDocsCheck({ directory, report: () => {} })).toBe(0);
  });

  it("reports every problem and fails", () => {
    writeDocs({ en: { "a.md": EN }, fr: { "b.md": FR } });
    const reported = [];

    expect(
      runDocsCheck({ directory, report: (line) => reported.push(line) }),
    ).toBe(1);
    expect(reported).toEqual([
      "[docs] a.md: missing in French",
      "[docs] b.md: missing in English",
    ]);
  });
});
