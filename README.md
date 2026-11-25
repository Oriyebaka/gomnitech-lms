# Gomnitech Solutions LMS

Training registration, entrance assessment, student portal and admin dashboard for Gomnitech Solutions Ltd.
See [CLAUDE.md](./CLAUDE.md) for the full build spec — read that first.

Two services that build and run independently and talk over REST. On Vercel they deploy as one project behind one
domain (see [Deployment](#deployment)); locally they are two processes.

```text
backend/      Express API (TypeScript), Prisma 6 on MongoDB Atlas  -> served at /api/*
frontend/     Next.js 16 App Router (TypeScript)                   -> served at /*
vercel.json   Declares both as Vercel services and routes between them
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
copy .env.example .env.local   # keep NEXT_PUBLIC_API_URL=http://localhost:4000 for this split-port setup
npm run dev                     # http://localhost:3000
```

Run both in separate terminals during development. Alternatively `vercel dev` from the repo root runs both
services together with the deployed routing (API on the same origin, under `/api/*`) — leave
`NEXT_PUBLIC_API_URL` unset for that.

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

**One Vercel project, two services, one domain.** The root [`vercel.json`](./vercel.json) declares a `backend`
service (root `backend/`) and a `frontend` service (root `frontend/`); the top-level `rewrites` send `/api/*` to
the backend and everything else to the frontend. Both services build independently and Vercel routes per request.
Everything still fits the free Hobby tier.

Because the API is served from the same domain as the site, two things that the older two-project setup needed
are gone: no cross-origin API host for the frontend to be told about, and no CORS exposure for browser traffic
(same-origin requests never preflight). `backend/src/app.ts` keeps the `cors()` middleware for the split-origin
setups below, not for this one.

```text
https://<project>.vercel.app/            -> frontend service (Next.js)
https://<project>.vercel.app/api/...     -> backend service (Express)
```

The rewrite passes the path through unchanged — `/api/trainings` reaches Express as `/api/trainings` — so the
`app.use("/api/…", …)` mounts in `backend/src/app.ts` are exactly right as they stand. The one adjustment made
for this: the health check is mounted at **both** `/health` and `/api/health`, since only `/api/*` reaches the
backend service here (a bare `/health` would hit the frontend and 404).

**No service bindings are declared, deliberately.** A binding injects a target service's internal URL into the
*calling* service's functions, and Vercel resolves it at runtime in functions only — not at build time, not in
middleware. This app has no server-to-server call to bind: every frontend→backend request is a browser `fetch`
from `frontend/src/lib/api/client.ts` (client-driven by design — CLAUDE.md forbids Next API routes and server
actions), and the browser cannot read a service binding. The public `/api/*` rewrite is what connects the two,
which is also why the backend service must be public rather than internal. If a server component or route handler
is ever added that calls the API from the server, that is the moment to add
`"bindings": [{ "type": "service", "service": "backend", "format": "url", "env": "BACKEND_URL" }]` to the
frontend service and read `process.env.BACKEND_URL` from it.

**Local development.** `vercel dev` from the repo root runs both services together with the production routing,
so the same-origin `/api/*` paths work locally. The two-terminal flow (`npm run dev` in each directory) still
works and is still split-origin — that is what `frontend/.env.local`'s `NEXT_PUBLIC_API_URL=http://localhost:4000`
is for. Leave `NEXT_PUBLIC_API_URL` **unset** on Vercel and under `vercel dev`; the API client defaults to an
empty base (same-origin) when it is absent.

**Environment variables** (Settings → Environment Variables): everything in `backend/.env.example` —
`DATABASE_URL`, `JWT_SECRET` (generate your own, e.g. `openssl rand -base64 32`), `JWT_EXPIRES_IN`,
`FRONTEND_URL`, `SMTP_*`, and `SEED_SUPER_ADMIN_*` only if you run the seed against production.
`NODE_ENV=production` tightens the rate limit to 10 req/15 min (vs. 100 in dev — see
`backend/src/middleware/rateLimit.ts`). `FRONTEND_URL` is now the *same* URL as the API's, i.e. the project's own
domain; it still matters because the transactional emails build portal links from it
(`backend/src/modules/*/*.emails.ts`).

Vercel's docs do not state whether environment variables in services mode are project-wide or scoped per
service. Treat that as unverified: check the build/runtime logs on the first deploy and confirm the backend
service actually sees `DATABASE_URL`.

**Before any of this can reach the database:** MongoDB Atlas → Network Access → **Allow access from anywhere
(`0.0.0.0/0`)**. Vercel functions have no fixed outbound IP, so an IP-restricted cluster rejects every connection
with no useful error on the Vercel side — the single most common "it deploys fine but every page 500s" cause.

Run `npm run db:push` once against the production Atlas cluster (from your machine, pointed at the same
`DATABASE_URL`), then `npm run db:seed` only on a fresh database — it is not idempotent against existing data.

**How the backend service is built — verify this on the first deploy.** The `backend` service carries no
`framework` key and keeps the service-level rewrite `/(.*)` → `/api/index` that the standalone backend project
used, so `backend/api/index.ts` (which default-exports the Express `app` as a serverless handler) stays the
entrypoint and `src/server.ts`'s `app.listen()` stays unused on Vercel. `package.json`'s
`postinstall: prisma generate` runs during `npm install`, which is what the Prisma client needs.

Vercel's services docs do not document how its Express framework preset picks an entrypoint (whether it expects
`app.listen()`, a default-exported handler, `package.json` `main`/`start`, or an explicit `entrypoint`), so this
config deliberately avoids depending on the preset. If a deploy shows the backend being built the wrong way,
the documented knob is a per-service `entrypoint` (`"entrypoint": "api/index.ts"`) — check the build log rather
than guessing.

Known tradeoff, unchanged by this move: `express-rate-limit`'s store is in-memory and serverless instances do not
share memory, so the login/signup/assessment-start limit is not a reliable *global* limit. Acceptable for a
free-tier app without real attackers yet; a shared store (e.g. Upstash Redis) would fix it properly, at the cost
of a third service.

One thing this setup fixes for free: preview deployments. Under the old two-project split, CORS was pinned to one
exact origin, so a preview deploy's random subdomain could not call the API. Now the API travels with the
deployment on the same origin, so previews work without a CORS rule.

**Alternative:** the backend is still a plain compiled Node app (`npm run build && node dist/server.js`, via
`src/server.ts`'s `app.listen()`) and the frontend a plain Next app (`npm run build && npm run start`), so either
can instead run as a long-running process on a VPS (Hostinger, etc.) or a platform like Render/Railway/Fly under
a process manager such as pm2, no Docker needed. That path has no rate-limiter caveat. It *is* split-origin, so
set `NEXT_PUBLIC_API_URL` and `FRONTEND_URL` to the two real hosts there.

## Brand assets

Logos are in `frontend/public/brand/` (see that folder's README for which file is which). The Groteska font
itself is not yet self-hosted — `frontend/public/fonts/` is still empty, so `frontend/src/lib/fonts.ts` falls
back to Plus Jakarta Sans until the real font files are dropped in (TODO left in that file).

The full brand guideline is archived at `docs/brand/GSL Visual Identity Guidelines.pdf` (not served to the
web app — kept for reference only).
