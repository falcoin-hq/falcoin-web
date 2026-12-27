import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  checkMessageFiles,
  flattenMessages,
  hasNothingToTranslate,
} from "./messages.mjs";
import { runMessagesCheck } from "./run-messages-check.mjs";

const EN = {
  greeting: "Hello {name}",
  items: "{count, plural, one {# item} other {# items}}",
  link: "Read <docs>the docs</docs>",
};

const FR = {
  greeting: "Bonjour {name}",
  items: "{count, plural, one {# objet} other {# objets}}",
  link: "Lire <docs>la doc</docs>",
};

function check(fr, identical = {}) {
  return checkMessageFiles({ files: { en: EN, fr }, identical });
}

describe("flattenMessages", () => {
  it("joins nested keys with dots", () => {
    expect(flattenMessages({ a: { b: "x", c: { d: "y" } }, e: "z" })).toEqual([
      ["a.b", "x"],
      ["a.c.d", "y"],
      ["e", "z"],
    ]);
  });
});

describe("hasNothingToTranslate", () => {
  it("accepts placeholders, numbers, punctuation, symbols, URLs and emails", () => {
    for (const value of [
      "{count}",
      "42 %",
      "—",
      "https://falcoin.app/docs",
      "{name} (hello@falcoin.app)",
      "{count, plural, one {#} other {# +}}",
      "<b>{value}</b>",
    ]) {
      expect(hasNothingToTranslate(value), value).toBe(true);
    }
  });

  it("refuses a value holding words", () => {
    expect(hasNothingToTranslate("Email")).toBe(false);
    expect(hasNothingToTranslate("{count, plural, other {# items}}")).toBe(
      false,
    );
  });

  it("reads invalid ICU as plain text", () => {
    expect(hasNothingToTranslate("{")).toBe(true);
    expect(hasNothingToTranslate("{ word")).toBe(false);
  });
});

describe("checkMessageFiles", () => {
  it("passes matching files", () => {
    expect(check(FR)).toEqual([]);
  });

  it("reports missing and extra keys", () => {
    const rest = { ...FR };
    delete rest.link;
    expect(check({ ...rest, extra: "Encore" })).toEqual([
      "fr: link is missing",
      "fr: extra is not in en",
    ]);
  });

  it("reports empty, blank and non-string values", () => {
    expect(check({ ...FR, greeting: "  ", items: "", link: 3 })).toEqual([
      "fr: greeting is empty",
      "fr: items is empty",
      "fr: link is not a string",
    ]);
  });

  it("reports invalid ICU in any language", () => {
    const problems = checkMessageFiles({
      files: { en: { ...EN, broken: "{oops" }, fr: { ...FR, broken: "{oups" } },
      identical: {},
    });
    expect(problems).toHaveLength(2);
    expect(problems[0]).toMatch(/^en: broken is not valid ICU/);
    expect(problems[1]).toMatch(/^fr: broken is not valid ICU/);
  });

  it("reports arguments and tags that differ from English", () => {
    expect(
      check({
        ...FR,
        greeting: "Bonjour {nom}",
        link: "Lire <doc>la doc</doc>",
      }),
    ).toEqual([
      "fr: greeting uses {nom} where en uses {name}",
      "fr: link uses <doc> where en uses <docs>",
    ]);
  });

  it("names a message without arguments", () => {
    const problems = checkMessageFiles({
      files: { en: { plain: "Hello {name}" }, fr: { plain: "Bonjour" } },
      identical: {},
    });
    expect(problems).toEqual(["fr: plain uses none where en uses {name}"]);
  });

  it("refuses a message left in English", () => {
    expect(check({ ...FR, greeting: "Hello {name}" })).toEqual([
      "fr: greeting is identical to en: translate it, or list it in messages/identical.json and say why in the pull request",
    ]);
  });

  it("accepts an identical message with nothing to translate", () => {
    const problems = checkMessageFiles({
      files: { en: { dash: "—" }, fr: { dash: "—" } },
      identical: {},
    });
    expect(problems).toEqual([]);
  });

  it("accepts an identical message listed as such", () => {
    expect(
      check({ ...FR, greeting: "Hello {name}" }, { fr: ["greeting"] }),
    ).toEqual([]);
  });

  it("keeps the list of identical messages exact", () => {
    expect(check(FR, { fr: ["greeting", "gone"], de: [], en: [] })).toEqual([
      "fr: greeting is listed in messages/identical.json but now differs",
      "fr: gone is listed in messages/identical.json but does not exist",
      "messages/identical.json lists de, which has no message file",
      "messages/identical.json lists en, which has no message file",
    ]);
  });

  it("checks an empty reference without failing", () => {
    expect(checkMessageFiles({ files: {}, identical: {} })).toEqual([]);
  });
});

describe("runMessagesCheck", () => {
  let directory;

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  function writeMessages(files) {
    directory = mkdtempSync(path.join(tmpdir(), "messages-"));
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(path.join(directory, name), JSON.stringify(content));
    }
  }

  it("returns 0 when every file passes", () => {
    writeMessages({ "en.json": EN, "fr.json": FR, "README.md": "ignored" });
    const reports = [];
    expect(
      runMessagesCheck({ directory, report: (line) => reports.push(line) }),
    ).toBe(0);
    expect(reports).toEqual([]);
  });

  it("returns 1 and reports every problem", () => {
    writeMessages({
      "en.json": EN,
      "fr.json": { ...FR, greeting: "Hello {name}" },
      "identical.json": { fr: ["items"] },
    });
    const reports = [];
    expect(
      runMessagesCheck({ directory, report: (line) => reports.push(line) }),
    ).toBe(1);
    expect(reports).toEqual([
      "The message files have 2 problem(s):\n" +
        "fr: greeting is identical to en: translate it, or list it in messages/identical.json and say why in the pull request\n" +
        "fr: items is listed in messages/identical.json but now differs",
    ]);
  });

  it("reports on stderr by default", () => {
    writeMessages({ "en.json": EN, "fr.json": {} });
    const original = console.error;
    const reports = [];
    console.error = (line) => reports.push(line);
    try {
      expect(runMessagesCheck({ directory })).toBe(1);
    } finally {
      console.error = original;
    }
    expect(reports).toHaveLength(1);
  });
});
