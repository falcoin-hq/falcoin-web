/*
 * The Content Security Policy of the exported pages. A static export cannot
 * draw a nonce per response, so the inline scripts Next.js writes into each
 * page are hashed at build time and the page carries its own policy in a meta
 * tag, placed at the top of <head>, before anything that could run.
 * A meta tag cannot carry frame-ancestors: public/_headers sends it instead.
 */
import { createHash } from "node:crypto";

const CONNECT_SOURCES = ["'self'"];

const IMAGE_SOURCES = ["'self'", "data:"];
const STYLE_SOURCES = ["'self'", "'unsafe-inline'"];

const SCRIPT_ELEMENT = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi;
const SCRIPT_OPENING = /<script\b/gi;
const SOURCE_ATTRIBUTE = /\ssrc\s*=/i;
const EVENT_HANDLER_ATTRIBUTE = /<[a-z][^>]*?\son[a-z]+\s*=/i;
const JAVASCRIPT_URL =
  /\s(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:/i;
const HEAD_OPENING = /<head\b[^>]*>/i;
const LEADING_CHARSET = /^\s*<meta\s+charset\s*=\s*["']?[\w-]+["']?\s*\/?>/i;
const POLICY_META =
  /<meta\s+http-equiv\s*=\s*["']Content-Security-Policy["']\s+content\s*=\s*"([^"]*)"\s*\/?>/gi;

export function hashScript(text) {
  const digest = createHash("sha256").update(text, "utf8").digest("base64");
  return `'sha256-${digest}'`;
}

export function supabaseOrigin(url) {
  if (typeof url !== "string" || url.trim() === "") {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set: the policy needs the Supabase origin.",
    );
  }
  const { protocol, origin } = new URL(url);
  if (protocol !== "https:" && protocol !== "http:") {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL is not an http(s) URL: ${url}`);
  }
  return origin;
}

export function findInlineScripts(html) {
  const scripts = [];
  let matched = 0;
  for (const [, attributes, text] of html.matchAll(SCRIPT_ELEMENT)) {
    matched += 1;
    if (!SOURCE_ATTRIBUTE.test(attributes)) scripts.push(text);
  }
  const opened = html.match(SCRIPT_OPENING)?.length ?? 0;
  const problems =
    opened === matched ? [] : ["a <script> element is not closed"];
  return { scripts, problems };
}

function withoutScripts(html) {
  return html.replace(SCRIPT_ELEMENT, "<script></script>");
}

export function findUnhashableScripts(html) {
  const markup = withoutScripts(html);
  const problems = [];
  if (EVENT_HANDLER_ATTRIBUTE.test(markup)) {
    problems.push("an inline event handler attribute (on…=) cannot be hashed");
  }
  if (JAVASCRIPT_URL.test(markup)) {
    problems.push("a javascript: URL cannot be hashed");
  }
  return problems;
}

export function buildPolicy({ scriptHashes, connectSources }) {
  const directives = {
    "default-src": ["'self'"],
    "script-src": ["'self'", ...[...new Set(scriptHashes)].sort()],
    "connect-src": [...new Set([...CONNECT_SOURCES, ...connectSources])],
    "img-src": IMAGE_SOURCES,
    "style-src": STYLE_SOURCES,
    "object-src": ["'none'"],
    "base-uri": ["'none'"],
    "form-action": ["'self'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

function removePolicies(html) {
  return html.replace(POLICY_META, "");
}

export function injectPolicy(html, policy) {
  const cleaned = removePolicies(html);
  const head = HEAD_OPENING.exec(cleaned);
  if (head === null) return null;
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`;
  const afterHead = head.index + head[0].length;
  const charset = LEADING_CHARSET.exec(cleaned.slice(afterHead));
  const position = afterHead + (charset === null ? 0 : charset[0].length);
  return cleaned.slice(0, position) + meta + cleaned.slice(position);
}

function policiesOf(html) {
  return [...html.matchAll(POLICY_META)].map((match) => ({
    content: match[1],
    index: match.index,
  }));
}

function scriptSourcesOf(policy) {
  const directive = policy
    .split(";")
    .map((part) => part.trim().split(/\s+/))
    .find(([name]) => name === "script-src");
  return new Set(directive?.slice(1) ?? []);
}

export function checkPage(html) {
  const policies = policiesOf(html);
  if (policies.length !== 1) {
    return [`expected one CSP meta tag, found ${policies.length}`];
  }
  const [{ content, index }] = policies;
  const problems = [];
  const head = HEAD_OPENING.exec(html);
  const firstScript = html.search(SCRIPT_OPENING);
  if (head === null || index < head.index) {
    problems.push("the CSP meta tag is not inside <head>");
  }
  if (firstScript !== -1 && firstScript < index) {
    problems.push("a script comes before the CSP meta tag");
  }
  const allowed = scriptSourcesOf(content);
  for (const forbidden of ["'unsafe-inline'", "'unsafe-eval'"]) {
    if (allowed.has(forbidden)) problems.push(`script-src allows ${forbidden}`);
  }
  for (const script of findInlineScripts(html).scripts) {
    if (!allowed.has(hashScript(script))) {
      problems.push("an inline script is missing from script-src");
    }
  }
  return problems;
}

export function securePage(html, { connectSources }) {
  const { scripts, problems } = findInlineScripts(html);
  problems.push(...findUnhashableScripts(html));
  if (problems.length > 0) return { html: null, problems };

  const policy = buildPolicy({
    scriptHashes: scripts.map(hashScript),
    connectSources,
  });
  const secured = injectPolicy(html, policy);
  if (secured === null)
    return { html: null, problems: ["the page has no <head>"] };
  return { html: secured, problems: checkPage(secured) };
}
