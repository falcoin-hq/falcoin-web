# falcoin-web

The public web app of Falcoin V3, served at
[v3.falcoin.app](https://v3.falcoin.app). It tracks what you own, account by
account — bank accounts, crypto accounts and anything else holding value —
and shows it all in the one currency you choose.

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

The development server listens on <http://localhost:3000>.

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
| `pnpm run format` | Prettier over the repository (`format:check` only reports) |
| `pnpm run build` | Static export into `out/`, then `out/version.json` |
| `pnpm run bundle` | Format check, lint, types, coverage and build, in that order |
| `pnpm run preview` | Builds, then serves `out/` through wrangler on port 8787 |

`pnpm run bundle` is the gate before pushing: it stops at the first problem.
The Git hooks installed by lefthook run most of it for you — gitleaks,
Prettier, ESLint, the type check and the tests on every commit, commitlint on
the message, and coverage plus the build before a push.

## What the app does

- **Sign-in** with Google or with an email and a password, email confirmation
  enforced. The methods offered are declared in `src/lib/auth/providers.ts`,
  and the one used last on this device is listed first.
- **Two-factor authentication**, TOTP, optional, offered once after signing up
  and managed from `/settings`.
- **Tracked accounts** at `/accounts`, each holding assets that are either
  liquid or not, with `/addresses` and `/transactions` alongside.
- **One base currency**, picked in `/settings`. Every amount is converted in the
  browser (`src/lib/valuation.ts`) at the latest rates; an amount with no rate
  is shown in its own currency and left out of the totals rather than counted
  as zero.
- **Your own data**: `/settings` offers to erase your data — sign-in trace,
  tracked accounts and what sign-in providers sent — while keeping the account,
  or to delete the account outright after typing its username.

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
coverage are the vendored shadcn/ui primitives, the generated database types,
the layouts and the test helpers under `src/test/`.

Tests are named after the behaviour they check. Pages and components are
rendered with `renderWithAuth()` and a fake Supabase client from `src/test/`,
so a test states which session it runs as and which rows the database answers
with.

Other conventions:

- Every page is a client component.
- Roles are compared through `src/lib/roles.ts` (`hasRoleAtLeast`), never with
  a hand-written list.
- Optional form fields are empty strings, turned into `NULL` in one place,
  `src/lib/repositories.ts`.
- Commits follow Conventional Commits, checked by commitlint
  (`commitlint.config.mjs`).
- pnpm only; never commit a `package-lock.json`.

## License

[AGPL-3.0](LICENSE).
