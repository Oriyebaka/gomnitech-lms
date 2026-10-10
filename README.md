# Gomnitech Solutions LMS

Training registration, entrance assessment, student portal and admin dashboard for Gomnitech Solutions Ltd.
See [CLAUDE.md](./CLAUDE.md) for the full build spec — read that first.

Two independently deployed services, no shared runtime:

```text
backend/    Express API (TypeScript), Prisma 6 on MongoDB Atlas
frontend/   Next.js 16 App Router (TypeScript)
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

**Both on Vercel, as two separate projects from this one repo** — pick a different Root Directory for each.
Everything runs on Vercel's free Hobby tier; no other platform or paid service required.

**Backend project** — Root Directory `backend`. The Express app is NOT run with `app.listen()` here: `backend/api/index.ts`
exports the Express app directly as a serverless function handler, and `backend/vercel.json` rewrites every
incoming path to it, so Express still does its own internal routing exactly as it does locally. No framework
preset, no build command override needed — `package.json`'s `postinstall: prisma generate` runs automatically
during `npm install`, which is what the Prisma client needs.

Known tradeoff of this path: `express-rate-limit`'s store is in-memory, and serverless functions don't share
memory across instances, so the login/signup/assessment-start rate limit is no longer a reliable global limit —
a burst of requests can land on separate cold instances that don't see each other. Acceptable for a free-tier app
without real attackers to worry about yet; a shared store (e.g. Upstash Redis) would fix it properly if it ever
matters, at the cost of a third service.

Env vars to set in the backend project's dashboard (Settings → Environment Variables): everything in
`backend/.env.example` — `DATABASE_URL`, `JWT_SECRET` (generate your own, e.g. `openssl rand -base64 32` —
Vercel has no "generate for me" button like some platforms), `JWT_EXPIRES_IN`, `FRONTEND_URL` (the frontend
project's URL — CORS is strict to it, see CLAUDE.md section 5), `SMTP_*`, and `SEED_SUPER_ADMIN_*` only if you
run the seed against production. `NODE_ENV=production` tightens the rate limit to 10 req/15 min (vs. 100 in
dev — see `backend/src/middleware/rateLimit.ts`).

Before any of this can reach the database: **MongoDB Atlas → Network Access → Allow access from anywhere
(`0.0.0.0/0`)**. Vercel functions have no fixed outbound IP, so an IP-restricted cluster rejects every connection
with no useful error on the Vercel side — this is the single most common "it deploys fine but every page 500s"
cause.

Run `npm run db:push` once against the production Atlas cluster (from your machine, pointed at the same
`DATABASE_URL`), then `npm run db:seed` only on a fresh database — it's not idempotent against existing data.

**Frontend project** — Root Directory `frontend`. Zero-config: Vercel auto-detects Next.js, no config file needed.
Set `NEXT_PUBLIC_API_URL` to the backend project's URL in its environment variables *before* the first build —
Next inlines `NEXT_PUBLIC_*` at build time, so changing it later means redeploying, not just restarting. Once both
projects are live, go back and set the backend's `FRONTEND_URL` to this project's URL, then redeploy the backend
so CORS actually matches.

Note: CORS is strict to one exact origin, so this only covers the frontend's *production* URL — a Vercel preview
deployment (a different branch, a PR) gets its own random subdomain and won't be able to call the API. Not an
issue for the one production site; would need a permissive-but-still-closed CORS rule (matching `*.vercel.app`
for this project specifically) if preview deploys need to hit the real API too.

**Alternative:** the backend is also a plain compiled Node app (`npm run build && node dist/server.js`, via
`src/server.ts`'s `app.listen()` — untouched, still used for local dev and this path) and the frontend a plain
Next app (`npm run build && npm run start`), so either can instead run as a long-running process on a regular VPS
(Hostinger, etc.) or a platform like Render/Railway/Fly that offers one, under a process manager like pm2, with
no Docker needed. That path doesn't have the rate-limiter caveat above. Same env vars apply either way.

## Brand assets

Logos are in `frontend/public/brand/` (see that folder's README for which file is which). The Groteska font
itself is not yet self-hosted — `frontend/public/fonts/` is still empty, so `frontend/src/lib/fonts.ts` falls
back to Plus Jakarta Sans until the real font files are dropped in (TODO left in that file).

The full brand guideline is archived at `docs/brand/GSL Visual Identity Guidelines.pdf` (not served to the
web app — kept for reference only).
