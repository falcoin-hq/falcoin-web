# falcoin-web

The public web app of Falcoin V3, served at
[v3.falcoin.app](https://v3.falcoin.app): the sign-in, the account settings and
the public pages.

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
- Vitest, Testing Library and jsdom for the tests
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

- Node.js 24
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

The development server listens on <http://localhost:3000>. Security keys and
passkeys only work there, on `localhost`: WebAuthn binds them to the host name,
and the local Supabase Auth expects that one, not `127.0.0.1` nor another local
name.

### Environment

`.env.local` holds two variables:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL, or `http://127.0.0.1:54321` for a local stack |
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
| `pnpm run lint` | ESLint, including the comment rule below |
| `pnpm run typecheck` | `tsc --noEmit` |
| `pnpm run check:french` | Fails on French text outside the French messages and docs |
| `pnpm run check:messages` | Checks the message files, see below |
| `pnpm run check:unused` | Knip: no unused file, export or dependency |
| `pnpm run format` | Prettier over the repository (`format:check` only reports) |
| `pnpm run build` | Static export into `out/`, then `out/version.json` |
| `pnpm run bundle` | Format check, lint, French, messages, types, unused code, coverage and build, in that order |
| `pnpm run preview` | Builds, then serves `out/` through wrangler on port 8787 |

`pnpm run bundle` is the gate before pushing: it stops at the first problem.
The Git hooks installed by lefthook run most of it for you, one after the
other — gitleaks, ESLint with its fixes, Prettier, the French and message
checks and the tests on every commit, commitlint on the message, and the type
check, coverage and the build before a push.

## What the app does

- **Sign-in** with Google or with an email and a password, email confirmation
  enforced. The methods offered are declared in `src/lib/auth-methods.ts`,
  and the one used last on this device is listed first.
- **Two-factor authentication**, optional: an authenticator app (TOTP), or a
  security key or passkey (WebAuthn), offered once after signing up and managed
  from `/settings`, where each second factor can be removed. Signing in asks
  for one of them, and an account that has both chooses which.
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

## New-version banner

A static export has no server to tell an open tab that a new version is out:
client-side navigation keeps running the JavaScript already loaded. So
`pnpm run build` ends with `scripts/write-version.mjs`, which copies the build
id Next.js generated into `out/version.json`, and `useNewVersion` polls that
file every ten minutes and whenever the tab becomes visible again. When the id
changes, a banner offers to reload.

`public/_headers` makes it work: it serves `version.json` with
`Cache-Control: no-store`, so a tab never polls its own cached copy, and marks
the content-hashed files under `_next/static/` as cacheable for a year. The
poll is skipped under `next dev`, where `version.json` does not exist.

## Code structure

```
src/
  app/            routes only: each page renders one feature component
  features/
    auth/         sign-in, sign-up funnel, second-factor challenge, session
    settings/     profile, language, base currency, two-factor, your data
    home/         the signed-in home page
    public/       the public pages under /en/ and /fr/
  components/
    ui/           presentation primitives (shadcn/ui on Base UI)
    form/         form fields shared by the features
    layout/       the app shell and the document
  hooks/          hooks shared by the features (useAuth, useList, useRecord)
  lib/            shared infrastructure: Supabase client, errors, second
                  factors, profile, paths, formatting
  i18n/           languages, messages and their providers
  test/           test helpers and fakes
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

- Roles are compared through `src/lib/roles.ts` (`hasRoleAtLeast`), never with
  a hand-written list.
- Commits follow Conventional Commits, checked by commitlint
  (`commitlint.config.mjs`).
- pnpm only; never commit a `package-lock.json`.

## License

[AGPL-3.0](LICENSE).
