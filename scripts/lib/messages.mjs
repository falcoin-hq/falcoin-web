/*
 * The checks every message file passes: the same keys in every language, no
 * empty or blank message, valid ICU with the same arguments and tags as the
 * English reference, and no message left identical to the English one unless
 * there is nothing to translate or messages/identical.json lists it.
 */
import { parse, TYPE } from "@formatjs/icu-messageformat-parser";

export const REFERENCE_LOCALE = "en";

const NOTHING_TO_TRANSLATE = /^[\s\p{N}\p{P}\p{S}]*$/u;
const URL_OR_EMAIL = /\b(?:https?:\/\/\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

export function flattenMessages(tree, prefix = "") {
  const entries = [];
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (value !== null && typeof value === "object") {
      entries.push(...flattenMessages(value, path));
    } else {
      entries.push([path, value]);
    }
  }
  return entries;
}

function collectNames(elements, names) {
  for (const element of elements) {
    if (element.type === TYPE.tag) {
      names.add(`<${element.value}>`);
      collectNames(element.children, names);
    } else if (element.type !== TYPE.literal && element.type !== TYPE.pound) {
      names.add(`{${element.value}}`);
    }
    for (const option of Object.values(element.options ?? {})) {
      collectNames(option.value, names);
    }
  }
  return names;
}

function textWithoutArguments(elements) {
  return elements
    .map((element) => {
      if (element.type === TYPE.literal) return element.value;
      if (element.type === TYPE.tag)
        return textWithoutArguments(element.children);
      return Object.values(element.options ?? {})
        .map((option) => textWithoutArguments(option.value))
        .join(" ");
    })
    .join(" ");
}

function parseMessage(value) {
  try {
    return { elements: parse(value), error: null };
  } catch (error) {
    return { elements: null, error: error.message };
  }
}

export function hasNothingToTranslate(value) {
  const { elements } = parseMessage(value);
  const text = elements === null ? value : textWithoutArguments(elements);
  return NOTHING_TO_TRANSLATE.test(text.replace(URL_OR_EMAIL, ""));
}

function describeNames(names) {
  return [...names].sort().join(", ") || "none";
}

function checkValues(locale, messages) {
  const problems = [];
  for (const [key, value] of messages) {
    if (typeof value !== "string") {
      problems.push(`${locale}: ${key} is not a string`);
    } else if (value.trim() === "") {
      problems.push(`${locale}: ${key} is empty`);
    } else {
      const { error } = parseMessage(value);
      if (error !== null)
        problems.push(`${locale}: ${key} is not valid ICU (${error})`);
    }
  }
  return problems;
}

function checkKeys(locale, reference, messages) {
  const problems = [];
  for (const key of reference.keys()) {
    if (!messages.has(key)) problems.push(`${locale}: ${key} is missing`);
  }
  for (const key of messages.keys()) {
    if (!reference.has(key))
      problems.push(`${locale}: ${key} is not in ${REFERENCE_LOCALE}`);
  }
  return problems;
}

function argumentsOf(value) {
  const { elements } = parseMessage(value);
  return elements === null ? null : collectNames(elements, new Set());
}

function checkArguments(locale, reference, messages) {
  const problems = [];
  for (const [key, value] of messages) {
    if (typeof value !== "string" || value.trim() === "") continue;
    if (!reference.has(key)) continue;
    const expected = argumentsOf(String(reference.get(key)));
    const actual = argumentsOf(value);
    if (expected === null || actual === null) continue;
    if (describeNames(expected) !== describeNames(actual)) {
      problems.push(
        `${locale}: ${key} uses ${describeNames(actual)} where ${REFERENCE_LOCALE} uses ${describeNames(expected)}`,
      );
    }
  }
  return problems;
}

function checkIdentical({ locale, reference, messages, allowed }) {
  const problems = [];
  for (const [key, value] of messages) {
    const isIdentical = value === reference.get(key);
    if (
      isIdentical &&
      !allowed.has(key) &&
      !hasNothingToTranslate(String(value))
    ) {
      problems.push(
        `${locale}: ${key} is identical to ${REFERENCE_LOCALE}: translate it, or list it in messages/identical.json and say why in the pull request`,
      );
    }
  }
  for (const key of allowed) {
    if (!messages.has(key)) {
      problems.push(
        `${locale}: ${key} is listed in messages/identical.json but does not exist`,
      );
    } else if (messages.get(key) !== reference.get(key)) {
      problems.push(
        `${locale}: ${key} is listed in messages/identical.json but now differs`,
      );
    }
  }
  return problems;
}

export function checkMessageFiles({ files, identical }) {
  const reference = new Map(flattenMessages(files[REFERENCE_LOCALE] ?? {}));
  const problems = checkValues(REFERENCE_LOCALE, reference);

  for (const [locale, tree] of Object.entries(files)) {
    if (locale === REFERENCE_LOCALE) continue;
    const messages = new Map(flattenMessages(tree));
    const allowed = new Set(identical[locale] ?? []);
    problems.push(
      ...checkKeys(locale, reference, messages),
      ...checkValues(locale, messages),
      ...checkArguments(locale, reference, messages),
      ...checkIdentical({ locale, reference, messages, allowed }),
    );
  }

  for (const locale of Object.keys(identical)) {
    if (!(locale in files) || locale === REFERENCE_LOCALE) {
      problems.push(
        `messages/identical.json lists ${locale}, which has no message file`,
      );
    }
  }

  return problems;
}
