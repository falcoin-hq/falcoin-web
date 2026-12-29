# falcoin-web

The public web app of Falcoin V3, served at
[v3.falcoin.app](https://v3.falcoin.app): the sign-in, the account settings,
the public pages and the public documentation.

It is a Next.js App Router project in **static export** mode: `next build`
produces plain files in `out/`, served by Cloudflare as static assets. There is
no middleware, no API route, no server action and no server rendering.
Everything runs in the browser and talks to Supabase directly.

## Stack

- Next.js (App Router, TypeScript), `output: "export"`, React 19
- Supabase — Postgres, Auth and row-level security, through
  `@supabase/supabase-js` in the browser
- Tailwind CSS 4 and shadcn/ui on Base UI
- react-hook-form and zod for forms, sonner for toasts
- Vitest, Testing Library and jsdom for the tests, Playwright for the browser
  test of the built pages
- Cloudflare Workers static assets for hosting

## Backend

The database, its access policies and its Edge Functions are a separate
Supabase project, maintained in their own repository. This app only ever holds
the project URL and its publishable key, both public by design: what a session
may read or write is decided by the policies in Postgres, never by this code.
Hiding a button here is a convenience; the database is what refuses the
request.

`src/lib/database.types.ts` is generated from that schema and never edited by
hand.

## Requirements

- Node.js 24, as pinned in `.nvmrc`
- pnpm 10.32.1 — `corepack enable` picks up the version pinned in
  `packageManager`
- [gitleaks](https://github.com/gitleaks/gitleaks) on your `PATH`, for the
  pre-commit hook

## Getting started

```bash
corepack enable
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec lefthook install
cp .env.example .env.local
pnpm run dev
```

The development server listens on <http://localhost:3000>. Passkeys only work
there, on `localhost`: WebAuthn binds them to the host name, and the local
Supabase Auth expects that one, not `127.0.0.1` nor another local name. When the app runs on another machine, forward its ports (3000 and 54321)
and open `localhost`.

### Environment

`.env.local` holds two variables:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL, or `http://localhost:54321` for a local stack |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The project's `sb_publishable_…` key |

Both are inlined into the bundle at build time, so changing one needs a new
build. Never put a secret key here: anything needing one belongs to an Edge
Function of the backend.

The app redirects sign-ins back to the origin it is served from, so every
origin it runs on has to be in the Supabase project's redirect allow list, with
the trailing slash the static export serves (`https://<domain>/login/`).

## Commands

| Command | What it does |
| --- | --- |
| `pnpm run dev` | Development server on port 3000 |
| `pnpm run test` | Unit tests, once |
| `pnpm run test:coverage` | Unit tests with coverage, failing below full coverage |
| `pnpm run test:e2e` | Playwright over the built `out/`, see "Browser test" |
| `pnpm run lint` | ESLint, including the comment rule below |
| `pnpm run typecheck` | `tsc --noEmit` |
| `pnpm run check:french` | Fails on French text outside the French messages and docs |
| `pnpm run check:messages` | Checks the message files, see below |
| `pnpm run check:docs` | Compares the English and French documentation block by block (also run by `build`) |
| `pnpm run check:unused` | Knip: no unused file, export or dependency |
| `pnpm run check:licenses` | Licenses of the production dependencies, see "Dependencies" |
| `pnpm run check:routes` | No app route named like a language code (also run by `build`) |
| `pnpm run format` | Prettier over the repository (`format:check` only reports) |
| `pnpm run build` | Route and docs checks, static export into `out/`, the CSP of every page, then `out/version.json` |
| `pnpm run bundle` | Format check, lint, French, messages, docs, licenses, types, unused code, coverage and build, in that order |
| `pnpm run preview` | Builds, then serves `out/` through wrangler on port 8787 |

`pnpm run bundle` is the gate before pushing: it stops at the first problem.
It leaves out the browser test, which needs a browser: run
`pnpm run test:e2e` after it.
The Git hooks installed by lefthook run most of it for you, one after the
other — gitleaks, ESLint with its fixes, Prettier, the French, message and
docs checks and the tests on every commit, commitlint on the message, and the type
check, coverage and the build before a push.

## What the app does

- **Sign-in** with Google, a wallet, a passkey or an email and a password,
  email confirmation enforced. The ways to sign up are declared in
  `src/lib/auth-methods.ts`; a passkey only signs in, once added from
  `/settings`. The method used last on this device is pointed out.
- **Two-factor authentication**, optional: an authenticator app (TOTP),
  offered once after signing up and managed from `/settings`, where it can be
  replaced or removed. Signing in then asks for its code.
- **One base currency**, picked in `/settings`.
- **Your own data**: `/settings` offers to erase your data — sign-in trace and
  what sign-in providers sent — while keeping the account, or to delete the
  account outright after typing its username.

## Messages

Every user-facing string lives in `messages/en.json` and `messages/fr.json`.
`pnpm run check:messages` (`scripts/check-messages.mjs`) fails unless both files
hold the same keys, no message is empty or blank, every message is valid ICU
with the same arguments and tags in both languages, and no French message is
identical to its English one. A message with nothing to translate (digits,
punctuation, an address) passes; a word that really is the same in French, such
as a brand name, is listed in `messages/identical.json`, and that list has to
stay exact.

## Documentation

`docs/en/` and `docs/fr/` hold the public documentation, plain Markdown that
GitHub renders too. Fumadocs (`fumadocs-mdx`, `fumadocs-core`, `fumadocs-ui`)
compiles it at build time into static pages under `/en/docs/` and `/fr/docs/`,
inside this app's build and under its CSP: no third party serves or sees them.
`src/features/docs/lib/source.ts` declares the source, one page tree per
language and no fallback from one language to the other; `meta.json` orders the
pages of each language. The labels Fumadocs shows (search, table of contents,
sidebar) come from `messages/*.json`, under `docs`.

- **Search** runs in the browser. `src/app/docs-search/route.ts` exports the
  index of every page once, at build time, to `/docs-search`, and the search
  dialog downloads it (served as JSON by `public/_headers`) and searches it
  locally (plain JavaScript, no
  WebAssembly): what a reader types never leaves the device.
- **Section links** are the same in both languages: each heading of a
  translated page takes the ID of the heading at the same place in its English
  version (`remark-english-heading-ids.ts`), and the build fails when they do
  not line up.
- **Parity**: `pnpm run check:docs` (`scripts/lib/docs-parity.mjs`) fails
  unless both languages hold the same files, `meta.json` files, frontmatter
  keys and, in each page, the same blocks in the same order — headings and
  their levels, paragraphs, lists and their items, tables and their rows,
  quotes, code blocks identical, links and images with the same targets apart
  from the language segment — and no heading or paragraph of three words or
  more left the same in both languages, unless `docs/identical.json` lists it.
  That list has to stay exact.
- **From the app**: `src/lib/docs-links.ts` maps each screen and topic to its
  page and section. The header of every app screen links to the page that
  explains it, and an (i) button beside some settings opens the right section,
  both in a new tab; `docs-links.test.ts` fails when a target page or section
  does not exist. The documentation links back to the public home and to the
  app.

## New-version banner

A static export has no server to tell an open tab that a new version is out:
client-side navigation keeps running the JavaScript already loaded. So
`pnpm run build` ends with `scripts/write-version.mjs`, which copies the build
id Next.js generated into `out/version.json`, and `useNewVersion` polls that
file every ten minutes and whenever the tab becomes visible again. When the id
changes, a banner offers to reload.

`public/_headers` makes it work: it serves `version.json` with
`Cache-Control: no-store`, so a tab never polls its own cached copy. The poll
is skipped under `next dev`, where `version.json` does not exist.

The files under `_next/static/` keep the default caching of Workers static
assets, `public, max-age=0, must-revalidate` with an ETag: a browser asks
again each time and gets a bodiless 304 while the file is unchanged. They are
not marked immutable because `_headers` also applies to the 404 page served
for a missing file, and a 404 cached for a year would break a page for good
in any browser that asked for a chunk before the deployment reached it.

## Content Security Policy

Every page carries a strict Content Security Policy in a
`<meta http-equiv="Content-Security-Policy">` tag, written at build time by
`scripts/csp.mjs` (logic in `scripts/lib/csp.mjs`) right after `next build`.
A static export cannot draw a nonce per response, so the policy lists the
SHA-256 of each inline script Next.js wrote into that page:

```
default-src 'self'; script-src 'self' 'sha256-…'; connect-src 'self' <Supabase origin>;
img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none';
base-uri 'none'; form-action 'self'
```

- `script-src` never allows `'unsafe-inline'` or `'unsafe-eval'`. The build
  fails on a page left without its policy, or holding a script it cannot hash
  (an unclosed `<script>`, an `on…=` attribute, a `javascript:` URL).
- `connect-src` adds the origin of `NEXT_PUBLIC_SUPABASE_URL`, read from the
  same environment files as `next build`. Wallet sign-in needs nothing more:
  the browser extension talks to its own network, the page only asks it to
  sign. Another origin the app calls goes into `CONNECT_SOURCES` at the top of
  `scripts/lib/csp.mjs`.
- `img-src` allows `data:` for the QR code of the authenticator setup and the
  icons wallets announce. `style-src` allows inline styles, which React and
  the UI primitives set; scripts stay locked.
- `public/_headers` adds what a meta tag cannot carry: `frame-ancestors
  'none'`, together with `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: no-referrer`. It never repeats `script-src` or
  `default-src`, since the browser would enforce both policies at once.
- zod is imported from `src/lib/zod.ts`, never from `"zod"` (ESLint refuses
  it): that module turns off its JIT compiler, whose `new Function` the policy
  blocks.
- The meta tag of the first page loaded stays in force while the app navigates
  client-side, so no page may bring an inline script of its own: `next/script`
  is refused by the Semgrep rules.

## Browser test

`pnpm run test:e2e` (Playwright, `e2e/`) serves the built `out/` with a small
static server and opens every exported page in Chromium: public pages under
`/en/` and `/fr/`, app pages with the browser set to English then French. A
page fails on any `securitypolicyviolation` event, a CSP error or page error
in the console, a missing message, or a message key shown instead of its
text. It also checks that app pages carry `noindex` and public pages do not,
that public pages link to both languages and `x-default`, that `sitemap.xml`
lists them, that client-side navigation into the documentation stays within
the policy, and that the documentation search finds a page.

```bash
pnpm exec playwright install chromium
pnpm run build
pnpm run test:e2e
```

On Linux, Chromium needs a few system libraries (`libnss3`, `libnspr4`,
`libasound2`); `pnpm exec playwright install --with-deps chromium` installs
them, which CI does.

## Search engines and source code

App pages carry `noindex`. Public pages link to both languages and to
`x-default` (the English version) with absolute URLs on `SITE_ORIGIN`
(`src/lib/site.ts`), and `src/app/sitemap.ts` writes `out/sitemap.xml` with
every public page and every page of the documentation in both languages. Two-letter segments at the root belong to
languages: `scripts/check-routes.mjs` fails the build on an app route named
like one.

The public footer links to the source code: the exact commit when the build
runs on Workers Builds, which provides `WORKERS_CI_COMMIT_SHA`, otherwise the
repository.

## Dependencies

- Installs always use `pnpm install --frozen-lockfile --ignore-scripts`.
- `pnpm-workspace.yaml` sets `minimumReleaseAge` to seven days: pnpm only
  resolves a version once it has been public for a week, which leaves time for
  a compromised release to be caught and pulled. Dependabot waits as long.
- `pnpm run check:licenses` (`scripts/lib/licenses.mjs`) reads
  `pnpm licenses list --prod` and accepts only MIT, ISC, BSD-2-Clause,
  BSD-3-Clause, Apache-2.0, 0BSD and BlueOak-1.0.0, alone or combined. The
  exceptions live in `scripts/license-exceptions.json`, each with its reason,
  and one that no longer matches a package fails the check too:
  - `caniuse-lite` (CC-BY-4.0): browser support data read at build time;
  - `@img/sharp-libvips-*` (LGPL-3.0-or-later): the native binary of `sharp`,
    an optional dependency of Next.js for image optimization, which the static
    export turns off; nothing of it is served.

## CI

`.github/workflows/ci.yml` runs on every pull request, with a read-only token,
no cache, and every action pinned to a full commit SHA. Each job runs commands
you can run locally:

| Job | Runs |
| --- | --- |
| ESLint | `pnpm run lint` |
| Types and unused code | `pnpm run typecheck`, `pnpm run check:unused` |
| Prettier | `pnpm run format:check` |
| Unit tests and coverage | `pnpm run test:coverage` |
| Build, CSP and both languages | `pnpm run build`, then `pnpm run test:e2e` |
| Pre-commit hooks | `lefthook run pre-commit` on the files of the pull request, failing if a hook changes one, then `gitleaks git --redact` on its commits |
| Messages and languages | `pnpm run check:french`, `pnpm run check:messages` |
| Licenses | `pnpm run check:licenses` |
| Dependency review | GitHub's dependency review, failing on any known vulnerability |
| CodeQL | CodeQL `security-extended` for JavaScript and TypeScript |
| Semgrep project rules | `semgrep --test semgrep/`, then `semgrep scan --config semgrep/ --error` |
| CI_OK | Fails unless every job above succeeded |

**CI_OK** always runs and is the only check the branch rules need. In CI,
gitleaks is downloaded at a pinned version and checked against its SHA-256
before use.

The Semgrep rules in `semgrep/` turn the security rules of this code into
errors: no `next/script`, no `dangerouslySetInnerHTML` or `innerHTML`, no
`eval`, `new Function` or string timers, no `exportKey`, no key or secret
written to `localStorage` or `sessionStorage`, and no `console` call in worker
code. Each rule has a sample next to it, and `semgrep --test semgrep/` proves
that it fires there. Semgrep is not an npm package: run it from its official
container image, or install the version pinned in the workflow with `pipx`.

Dependabot (`.github/dependabot.yml`) proposes npm and GitHub Actions updates
weekly, minor and patch grouped, seven days after their release.

## Code structure

```
src/
  app/            routes only: each page renders one feature component
  features/
    auth/         sign-in, sign-up funnel, second-factor challenge, session
    settings/     profile, language, base currency, two-factor, your data
    home/         the signed-in home page
    public/       the public pages under /en/ and /fr/
    docs/         the documentation under /en/docs/ and /fr/docs/
  components/
    ui/           presentation primitives (shadcn/ui on Base UI)
    form/         form fields shared by the features
    layout/       the app shell and the document
    docs/         the links from the app to the documentation
  hooks/          hooks shared by the features (useAuth, useList, useRecord)
  lib/            shared infrastructure: Supabase client, errors, second
                  factors, profile, paths, formatting
  i18n/           languages, messages and their providers
  test/           test helpers and fakes
e2e/              the Playwright test and its static server
scripts/          build steps and checks, their logic in scripts/lib/
semgrep/          the Semgrep rules and their samples
```

A feature keeps what it owns in `components/`, `hooks/` and `lib/`; its
reads are in `lib/queries.ts` and its writes in `lib/repositories.ts`, and a
component gets its data from a hook, never from Supabase. Dependencies go one
way, `app` to `features` to the shared folders, and a feature never imports
another one: what two features need lives in the shared folders.

ESLint (`eslint-rules/conventions.mjs`) checks the rest on every commit: one
component per file, named after it in kebab-case; named exports; props typed
as `<Component>Props`; booleans named `is`, `has`, `can` or `should`; explicit
return types; no `any`, non-null assertion or type assertion; size and
complexity limits; sorted imports through the `@/` alias; no barrel file and
no import cycle. TypeScript runs with `noUncheckedIndexedAccess` and
`exactOptionalPropertyTypes`, and data crossing a boundary (a network answer,
storage, the URL, a browser event) is parsed with zod before use.

## Conventions

**Comments are a file header or nothing.** A file may open with a comment
saying what it is for; below the first statement, names carry the intent. The
local ESLint rule `falcoin-comments/only-header-comments`
(`eslint-rules/comments.mjs`) enforces it everywhere except the generated
types, allows only a few tool directives (`@ts-expect-error` with a reason,
`@vitest-environment`, `gitleaks:allow`), and refuses coverage exclusions.
ESLint directive comments are refused as well.

**Every line is tested.** Coverage is measured over every source file, tested
or not, and the suite must cover all statements, branches, functions and lines.
There are no `istanbul`, `v8` or `c8` ignore comments; when a branch cannot be
reached, the code is changed so it no longer exists. The only files left out of
coverage are the tests themselves and the test helpers under `src/test/`.

Tests are named after the behaviour they check. Pages and components are
rendered with `renderWithAuth()` and a fake Supabase client from `src/test/`,
so a test states which session it runs as and which rows the database answers
with.

Other conventions:

- Commits follow Conventional Commits, checked by commitlint
  (`commitlint.config.mjs`).
- pnpm only; never commit a `package-lock.json`.

## License

[AGPL-3.0](LICENSE).
