/*
 * Visits every page of the static export in a real browser and fails on
 * anything the Content Security Policy blocks and on any missing message:
 * public pages under each language prefix, app pages with the browser set to
 * English then French. Needs a fresh `pnpm run build`.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { type BrowserContext, expect, type Page, test } from "@playwright/test";

const EXPORT_DIRECTORY = "out";
const LOCALES = ["en", "fr"] as const;
const BROWSER_LOCALES = { en: "en-US", fr: "fr-FR" } as const;
const ERROR_PAGES = new Set(["/404.html", "/404/", "/_not-found/"]);
const CSP_CONSOLE_MESSAGE =
  /Content Security Policy|Refused to (?:load|execute|evaluate|connect|apply)/i;
const MISSING_MESSAGE = /MISSING_MESSAGE|IntlError/;

type Locale = (typeof LOCALES)[number];

type Visit = {
  path: string;
  browserLocale: Locale;
  expectedLang: Locale | null;
};

function exportedPaths(): string[] {
  return readdirSync(EXPORT_DIRECTORY, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map((file) => file.split(path.sep).join("/"))
    .map((file) =>
      file.endsWith("index.html")
        ? `/${file.slice(0, -"index.html".length)}`
        : `/${file}`,
    )
    .sort();
}

function localeOfPath(pagePath: string): Locale | null {
  const segment = pagePath.split("/")[1];
  return LOCALES.find((locale) => locale === segment) ?? null;
}

function visitsOf(pagePath: string): Visit[] {
  if (ERROR_PAGES.has(pagePath)) {
    return [{ path: pagePath, browserLocale: "en", expectedLang: null }];
  }
  const prefix = localeOfPath(pagePath);
  if (prefix !== null) {
    return [{ path: pagePath, browserLocale: prefix, expectedLang: prefix }];
  }
  return LOCALES.map((locale) => ({
    path: pagePath,
    browserLocale: locale,
    expectedLang: locale,
  }));
}

function messageKeyPattern(): RegExp {
  const messages: Record<string, unknown> = JSON.parse(
    readFileSync("messages/en.json", "utf8"),
  );
  const namespaces = Object.keys(messages).join("|");
  return new RegExp(`\\b(?:${namespaces})\\.[a-zA-Z]+(?:\\.[a-zA-Z]+)*\\b`);
}

async function watchProblems(
  context: BrowserContext,
  page: Page,
): Promise<string[]> {
  const problems: string[] = [];
  await context.exposeBinding("reportViolation", (_source, text: string) => {
    problems.push(`CSP violation: ${text}`);
  });
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = Reflect.get(window, "reportViolation");
      if (typeof report === "function") {
        report(
          `${event.effectiveDirective} blocked ${event.blockedURI || "inline"} (${event.sourceFile}:${event.lineNumber})`,
        );
      }
    });
  });
  page.on("console", (message) => {
    const text = message.text();
    if (CSP_CONSOLE_MESSAGE.test(text)) problems.push(`Console: ${text}`);
    if (MISSING_MESSAGE.test(text)) problems.push(`Message: ${text}`);
  });
  page.on("pageerror", (error) => {
    problems.push(`Page error: ${error.message}`);
  });
  return problems;
}

async function settle(page: Page, expectedLang: Locale | null): Promise<void> {
  await page.waitForLoadState("networkidle");
  if (expectedLang === null) return;
  await expect(page.locator("html")).toHaveAttribute("lang", expectedLang);
  await expect(page.getByRole("status")).toHaveCount(0);
}

const paths = exportedPaths();
const keyPattern = messageKeyPattern();

test("the export holds both languages of the public pages", () => {
  for (const locale of LOCALES) {
    expect(paths).toContain(`/${locale}/`);
  }
});

for (const pagePath of paths) {
  for (const visit of visitsOf(pagePath)) {
    test(`${visit.path} in ${visit.browserLocale} runs under the CSP with every message`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        locale: BROWSER_LOCALES[visit.browserLocale],
      });
      const page = await context.newPage();
      const problems = await watchProblems(context, page);

      await page.goto(visit.path);
      await settle(page, visit.expectedLang);

      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(keyPattern);
      expect(problems).toEqual([]);
      await context.close();
    });
  }
}

test("client-side navigation between public pages stays under the CSP", async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: "en-US" });
  const page = await context.newPage();
  const problems = await watchProblems(context, page);

  await page.goto("/en/");
  await settle(page, "en");
  const footer = page.getByRole("contentinfo");
  await footer.getByRole("link", { name: "Security" }).click();
  await expect(page).toHaveURL(/\/en\/security\/$/);
  await footer.getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/en\/privacy\/$/);
  await settle(page, "en");

  expect(problems).toEqual([]);
  await context.close();
});
