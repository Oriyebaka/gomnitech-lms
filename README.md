# Gomnitech Solutions LMS

Training registration, entrance assessment, student portal and admin dashboard for Gomnitech Solutions Ltd.
See [CLAUDE.md](./CLAUDE.md) for the full build spec — read that first.

Two independently deployed services, no shared runtime: the frontend ships to Vercel, the backend to Render.
See [Deployment](#deployment) for the dashboard steps.

```text
backend/    Express API (TypeScript), Prisma 6 on MongoDB Atlas  -> Render
frontend/   Next.js 16 App Router (TypeScript)                   -> Vercel
```

## Prerequisites

- Node.js 20+
- A MongoDB Atlas connection string

## Backend setup

```text
cd backend
npm install
copy .env.example .env   # fill in DATABASE_URL, JWT_SECRET, SEED_SUPER_ADMIN_*, SMTP_*
npm run db:push          # sync Prisma schema to Atlas (no migrate on Mongo)
npm run db:seed          # SUPER_ADMIN + 3 sample trainings + 1 sample assessment
npm run dev               # http://localhost:4000
```

`googleapis` was added to `backend/package.json` for the Google Sheets integration below but could not be
installed from the session that added it (package installs need explicit permission there) — run `npm install`
once to materialize it before `npm run dev`/`npm run build` will succeed.

## Payment & registration setup

New applicants fill a **free** registration form, which sends no email and quotes no fee. Staff then select
applicants by hand at **`/admin/registrations`**; selecting someone emails them a congratulations message with
their payment link. Only after they pay does an account appear in MongoDB. See [CLAUDE.md](./CLAUDE.md) section
9a for the full flow. Two things to set up:

**Paystack** — create an account at [paystack.com](https://paystack.com), then from the dashboard: Settings → API
Keys & Webhooks → copy the **Secret Key** (test key while developing, live key in production) into
`PAYSTACK_SECRET_KEY`. Nothing else is needed — this is the hosted-checkout integration, so no public key or
frontend SDK is involved; the backend calls Paystack's REST API directly with the secret key.

**Google Sheets** — the registration form's content is written here, not to MongoDB. To set it up:
1. Go to [console.cloud.google.com](https://console.cloud.google.com), create a project (or reuse one).
2. **APIs & Services → Library** → search "Google Sheets API" → Enable.
3. **APIs & Services → Credentials** → Create Credentials → **Service Account**. Give it any name; no roles
   needed at the project level.
4. Open the new service account → **Keys** → Add Key → Create new key → **JSON**. This downloads a JSON file —
   keep it secret, it's a credential.
5. From that JSON file: copy `client_email` into `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `private_key` into
   `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` exactly as it appears (its `\n` escapes are converted back to real
   newlines in code — don't manually reformat it).
6. Create a new Google Sheet. Add a tab literally named **Registrations** with a header row matching
   `backend/src/lib/sheets.ts`'s `REGISTRATION_SHEET_HEADER` (Submitted at, Name, Email, Phone, Training, Level,
   Has internet access, Has a PC, Motivation, Payment status, Payment reference, Amount paid — 12 columns, A to
   L). The last three are written blank with status `Pending` when the form is submitted and filled in only if
   the applicant is later selected and pays, so an unpaid row is the normal state, not an error.
7. **Share** the sheet with the service account's email (from step 5) as an **Editor** — this is the step people
   usually miss; a service account has no access to a sheet until it's explicitly shared with it, same as sharing
   with a person.
8. Copy the sheet's ID from its URL (`https://docs.google.com/spreadsheets/d/<THIS PART>/edit`) into
   `GOOGLE_SHEETS_SPREADSHEET_ID`.

Both integrations degrade the same way the rest of the app does when unconfigured (see `lib/mailer.ts`'s SMTP
fallback): missing env vars don't crash the app at boot, but `/api/payments/*` and `/api/registrations` return a
clear 503 until they're set. One exception worth knowing: a failed **Sheets append** fails the registration
request outright (502), because the sheet is the only place the form's answers are stored. The later
payment-status write-back only logs on failure, since MongoDB is the system of record for payment.

`REGISTRATION_FEE_NGN` sets what Paystack charges. It is backend-only: no page on the site displays an amount,
and the figure is shown to the applicant by Paystack's own checkout after they have been selected.

**After deploying this change, run the one-off backfill once:** `npx ts-node scripts/backfill-registration-fields.ts`
from `backend/`. Registration rows created earlier are *missing* the new `selectedAt` field rather than holding
null, and on MongoDB a `selectedAt: null` filter does not match a missing field — so without it the admin page's
default "Awaiting selection" tab hides every pre-existing applicant.

## Frontend setup

```text
cd frontend
npm install
copy .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                     # http://localhost:3000
```

Run both in separate terminals during development.

## End-to-end tests

Playwright specs live in `frontend/e2e/`. They expect both dev servers already running (no `webServer` auto-start —
see `frontend/playwright.config.ts`). Set `PLAYWRIGHT_BASE_URL` if the frontend landed on a port other than
`http://localhost:3000`.

For reliable results, test a production build rather than the dev server:

```text
cd frontend
npm run build
npm run start          # serves on :3000 — leave running in another terminal
npm run test:e2e
```

Admin-flow specs are skipped unless you provide credentials in the shell (never in the spec files):
`E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e`.

## Deployment

**Frontend on Vercel, backend on Render — two independent deployments, two origins.**

**Backend (Render).** `backend/render.yaml` describes a single web service: a persistent Node process
(`src/server.ts`'s `app.listen()` — the same entry point local dev uses, untouched). Render auto-detects
`render.yaml` in the repo on first connect ("Blueprint"), or set the dashboard's Root Directory to `backend` by
hand if you create the service manually instead.

- `buildCommand: npm ci --include=dev && npx prisma generate && npm run build`. `--include=dev` is required, not
  optional: Render sets `NODE_ENV=production`, which makes npm skip devDependencies — and both `typescript` (the
  build) and the `prisma` CLI (`generate`) live there. Without it the build fails with `tsc: not found`.
- `startCommand: npm run start` → `node dist/server.js`.
- `healthCheckPath: /health` (`backend/src/app.ts`) keeps the free instance from being marked unhealthy.
- Env vars to set in the dashboard (`render.yaml` marks these `sync: false` so they're never read from the repo):
  `DATABASE_URL`, `FRONTEND_URL` (the Vercel site's URL — CORS is strict to it), `SMTP_*`, and
  `SEED_SUPER_ADMIN_*` only if you run the seed against production. `JWT_SECRET` is generated once by Render
  itself (`generateValue: true`); `NODE_ENV=production` and `JWT_EXPIRES_IN=7d` are set directly in the file.
  `NODE_ENV=production` also tightens the rate limit to 10 req/15 min (vs. 100 in dev — see
  `backend/src/middleware/rateLimit.ts`).
- Render injects `PORT` itself; `backend/src/lib/env.ts` reads it with `z.coerce.number()`, so nothing else to set.

**Before any of this can reach the database:** MongoDB Atlas → Network Access → **Allow access from anywhere
(`0.0.0.0/0`)**. Render's free plan has no fixed outbound IP, so an IP-restricted cluster rejects every connection
with no useful error on the Render side — the single most common "it deploys fine but every request 500s" cause.

Run `npm run db:push` once against the production Atlas cluster (from your machine, pointed at the same
`DATABASE_URL`), then `npm run db:seed` only on a fresh database — it is not idempotent against existing data.

**Frontend (Vercel).** Root Directory `frontend`. Zero-config: Vercel auto-detects Next.js, no config file needed.
Set `NEXT_PUBLIC_API_URL` to the Render service's URL in the project's environment variables *before* the first
build — Next inlines `NEXT_PUBLIC_*` at build time, so changing it later means redeploying, not just restarting.
Once both are live, go back and set the backend's `FRONTEND_URL` on Render to this project's URL, then redeploy
the backend so CORS actually matches.

**CORS is load-bearing here, not optional.** The two services are on different origins, so every browser call
from `frontend/src/lib/api/client.ts` crosses origins; `backend/src/app.ts`'s `cors({ origin: env.FRONTEND_URL })`
is strict to one exact origin. That means a Vercel *preview* deployment (a different branch or PR, its own random
subdomain) can't call the API — not an issue for the one production site, but worth knowing if preview deploys
ever need live data. Fixing that would mean a permissive-but-still-closed rule (matching `*.vercel.app` for this
project specifically), not opening CORS wide.

**Known tradeoff:** Render's free plan spins the instance down when idle, so the first request after a quiet
period pays a cold-start delay. A paid "always on" instance removes it if that matters.

**Alternative (unused by the two deploys above, but still here):** both services are also plain long-running
processes, so either can run instead under a process manager such as pm2 on a regular VPS (Hostinger, etc.), with
no Docker needed — `npm run build && node dist/server.js` for the backend, `npm run build && npm run start` for
the frontend. Same env vars apply.

## Brand assets

Logos are in `frontend/public/brand/` (see that folder's README for which file is which). The Groteska font
itself is not yet self-hosted — `frontend/public/fonts/` is still empty, so `frontend/src/lib/fonts.ts` falls
back to Plus Jakarta Sans until the real font files are dropped in (TODO left in that file).

The full brand guideline is archived at `docs/brand/GSL Visual Identity Guidelines.pdf` (not served to the
web app — kept for reference only).
