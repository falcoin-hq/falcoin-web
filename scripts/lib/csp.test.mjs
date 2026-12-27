import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  buildPolicy,
  checkPage,
  findInlineScripts,
  findUnhashableScripts,
  hashScript,
  injectPolicy,
  securePage,
  supabaseOrigin,
} from "./csp.mjs";
import { runCsp } from "./run-csp.mjs";

const SUPABASE = "https://abc.supabase.co";

const PAGE =
  '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><title>Page</title>' +
  '<script src="/_next/static/chunks/a.js" async=""></script>' +
  "<script>self.__next_f.push([0])</script></head>" +
  '<body><p>Hello</p><script>self.__next_f.push([1,"x"])</script></body></html>';

function policyOf(html) {
  return /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(
    html,
  )?.[1];
}

describe("hashScript", () => {
  it("returns the CSP source of the SHA-256 of the script text", () => {
    const expected = createHash("sha256").update("alert(1)").digest("base64");
    expect(hashScript("alert(1)")).toBe(`'sha256-${expected}'`);
  });

  it("hashes the UTF-8 bytes of non-ASCII text", () => {
    const expected = createHash("sha256")
      .update(Buffer.from("\u00e9", "utf8"))
      .digest("base64");
    expect(hashScript("\u00e9")).toBe(`'sha256-${expected}'`);
  });
});

describe("supabaseOrigin", () => {
  it("keeps only the origin of the project URL", () => {
    expect(supabaseOrigin("https://abc.supabase.co/rest/v1/")).toBe(SUPABASE);
    expect(supabaseOrigin("http://127.0.0.1:54321")).toBe(
      "http://127.0.0.1:54321",
    );
  });

  it("refuses a missing or blank URL", () => {
    expect(() => supabaseOrigin(undefined)).toThrow(/is not set/);
    expect(() => supabaseOrigin("  ")).toThrow(/is not set/);
  });

  it("refuses a URL that is not http or https", () => {
    expect(() => supabaseOrigin("ftp://abc.supabase.co")).toThrow(
      /not an http\(s\) URL/,
    );
    expect(() => supabaseOrigin("not a url")).toThrow();
  });
});

describe("findInlineScripts", () => {
  it("returns the text of inline scripts and skips external ones", () => {
    expect(findInlineScripts(PAGE)).toEqual({
      scripts: ["self.__next_f.push([0])", 'self.__next_f.push([1,"x"])'],
      problems: [],
    });
  });

  it("finds nothing in a page without scripts", () => {
    expect(findInlineScripts("<html><head></head></html>")).toEqual({
      scripts: [],
      problems: [],
    });
  });

  it("ends a script where a browser does, whatever follows the end tag name", () => {
    expect(
      findInlineScripts("<script>a()</script\t\n bar><script>b()</SCRIPT >"),
    ).toEqual({ scripts: ["a()", "b()"], problems: [] });
  });

  it("keeps a longer tag name inside the script", () => {
    expect(
      findInlineScripts("<script>x = '</scripts>'</script>").scripts,
    ).toEqual(["x = '</scripts>'"]);
  });

  it("reports a script element that is never closed", () => {
    expect(
      findInlineScripts("<head><script>a()</script><script>b()").problems,
    ).toEqual(["a <script> element is not closed"]);
  });
});

describe("findUnhashableScripts", () => {
  it("accepts markup without inline handlers or javascript: URLs", () => {
    expect(findUnhashableScripts(PAGE)).toEqual([]);
  });

  it("ignores handler-like text inside a script", () => {
    expect(findUnhashableScripts('<script>"<img onerror=x>"</script>')).toEqual(
      [],
    );
  });

  it("reports an inline event handler attribute", () => {
    expect(findUnhashableScripts('<img src="/a.png" onerror="x()">')).toEqual([
      "an inline event handler attribute (on…=) cannot be hashed",
    ]);
  });

  it("reports a javascript: URL", () => {
    expect(findUnhashableScripts('<a href="javascript:x()">a</a>')).toEqual([
      "a javascript: URL cannot be hashed",
    ]);
  });
});

describe("buildPolicy", () => {
  it("lists the hashes once, sorted, next to 'self' and without unsafe sources", () => {
    const policy = buildPolicy({
      scriptHashes: ["'sha256-b'", "'sha256-a'", "'sha256-b'"],
      connectSources: [SUPABASE],
    });

    expect(policy).toBe(
      "default-src 'self'; script-src 'self' 'sha256-a' 'sha256-b'; " +
        `connect-src 'self' ${SUPABASE}; img-src 'self' data:; ` +
        "style-src 'self' 'unsafe-inline'; object-src 'none'; " +
        "base-uri 'none'; form-action 'self'",
    );
  });

  it("does not repeat a connect source", () => {
    expect(
      buildPolicy({ scriptHashes: [], connectSources: ["'self'"] }),
    ).toContain("connect-src 'self';");
  });
});

describe("injectPolicy", () => {
  it("places the meta tag right after the leading charset", () => {
    const html = injectPolicy(PAGE, "default-src 'self'");
    expect(html).toContain(
      '<head><meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="default-src \'self\'"/><title>',
    );
  });

  it("places the meta tag first in a head without a charset", () => {
    expect(injectPolicy("<html><head lang=x><title>a</title>", "p")).toBe(
      '<html><head lang=x><meta http-equiv="Content-Security-Policy" content="p"/><title>a</title>',
    );
  });

  it("replaces a policy written by a previous run", () => {
    const once = injectPolicy(PAGE, "first");
    const twice = injectPolicy(once, "second");
    expect(policyOf(twice)).toBe("second");
    expect(twice.match(/Content-Security-Policy/g)).toHaveLength(1);
  });

  it("returns null for a document without a head", () => {
    expect(injectPolicy("<p>no head</p>", "p")).toBeNull();
  });
});

describe("checkPage", () => {
  it("accepts a page secured by securePage", () => {
    const { html } = securePage(PAGE, { connectSources: [SUPABASE] });
    expect(checkPage(html)).toEqual([]);
  });

  it("reports a page without a policy, or with two", () => {
    expect(checkPage(PAGE)).toEqual(["expected one CSP meta tag, found 0"]);
    const meta = '<meta http-equiv="Content-Security-Policy" content="a"/>';
    expect(checkPage(`<head>${meta}${meta}</head>`)).toEqual([
      "expected one CSP meta tag, found 2",
    ]);
  });

  it("reports a policy outside the head or after a script", () => {
    const meta = `<meta http-equiv="Content-Security-Policy" content="script-src 'self'"/>`;
    expect(checkPage(`${meta}<p>no head</p>`)).toEqual([
      "the CSP meta tag is not inside <head>",
    ]);
    expect(
      checkPage(`<head><script src="/a.js"></script>${meta}</head>`),
    ).toEqual(["a script comes before the CSP meta tag"]);
  });

  it("reports unsafe script sources and inline scripts without their hash", () => {
    const meta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'"/>`;
    expect(checkPage(`<head>${meta}<script>a()</script></head>`)).toEqual([
      "script-src allows 'unsafe-inline'",
      "script-src allows 'unsafe-eval'",
      "an inline script is missing from script-src",
    ]);
  });

  it("reports inline scripts when the policy has no script-src", () => {
    const meta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'"/>`;
    expect(checkPage(`<head>${meta}<script>a()</script></head>`)).toEqual([
      "an inline script is missing from script-src",
    ]);
  });
});

describe("securePage", () => {
  it("allows exactly the inline scripts of the page", () => {
    const { html, problems } = securePage(PAGE, {
      connectSources: [SUPABASE],
    });

    expect(problems).toEqual([]);
    expect(policyOf(html)).toContain(
      `script-src 'self' ${[
        hashScript("self.__next_f.push([0])"),
        hashScript('self.__next_f.push([1,"x"])'),
      ]
        .sort()
        .join(" ")};`,
    );
    expect(policyOf(html)).toContain(`connect-src 'self' ${SUPABASE};`);
  });

  it("refuses a page with a script it cannot hash", () => {
    expect(
      securePage('<head></head><body onload="x()"></body>', {
        connectSources: [],
      }),
    ).toEqual({
      html: null,
      problems: ["an inline event handler attribute (on…=) cannot be hashed"],
    });
  });

  it("refuses a page with an unclosed script", () => {
    expect(
      securePage("<head><script>a()", { connectSources: [] }).problems,
    ).toEqual(["a <script> element is not closed"]);
  });

  it("refuses a page without a head", () => {
    expect(securePage("<p>a</p>", { connectSources: [] })).toEqual({
      html: null,
      problems: ["the page has no <head>"],
    });
  });
});

describe("runCsp", () => {
  const directories = [];

  afterEach(() => {
    for (const directory of directories.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  function exportWith(files) {
    const directory = mkdtempSync(path.join(tmpdir(), "csp-"));
    directories.push(directory);
    for (const [name, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(directory, name)), { recursive: true });
      writeFileSync(path.join(directory, name), content);
    }
    return directory;
  }

  function run(directory, supabaseUrl = SUPABASE) {
    const reports = [];
    const logs = [];
    const code = runCsp({
      directory,
      supabaseUrl,
      report: (message) => reports.push(message),
      log: (message) => logs.push(message),
    });
    return { code, reports, logs };
  }

  it("writes the policy into every HTML page, nested or not", () => {
    const directory = exportWith({
      "index.html": PAGE,
      "en/security/index.html": PAGE,
      "version.json": "{}",
    });

    expect(run(directory)).toEqual({
      code: 0,
      reports: [],
      logs: ["[csp] 2 pages secured"],
    });
    for (const name of ["index.html", "en/security/index.html"]) {
      const html = readFileSync(path.join(directory, name), "utf8");
      expect(checkPage(html)).toEqual([]);
    }
    expect(readFileSync(path.join(directory, "version.json"), "utf8")).toBe(
      "{}",
    );
  });

  it("fails and names each page it could not secure", () => {
    const directory = exportWith({
      "index.html": PAGE,
      "broken/index.html": '<head></head><a href="javascript:x()">a</a>',
    });

    const { code, reports } = run(directory);

    expect(code).toBe(1);
    expect(reports).toEqual([
      `The CSP step failed:\n${path.join("broken", "index.html")}: a javascript: URL cannot be hashed`,
    ]);
  });

  it("fails without any HTML page", () => {
    const directory = exportWith({ "version.json": "{}" });
    expect(run(directory).reports).toEqual([
      `The CSP step failed:\nno HTML page in ${directory}`,
    ]);
  });

  it("fails without the Supabase URL", () => {
    const directory = exportWith({ "index.html": PAGE });
    expect(run(directory, "")).toEqual({
      code: 1,
      reports: [
        "NEXT_PUBLIC_SUPABASE_URL is not set: the policy needs the Supabase origin.",
      ],
      logs: [],
    });
    expect(readFileSync(path.join(directory, "index.html"), "utf8")).toBe(PAGE);
  });
});
