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

## Brand assets

Logos are in `frontend/public/brand/` (see that folder's README for which file is which). The Groteska font
itself is not yet self-hosted — `frontend/public/fonts/` is still empty, so `frontend/src/lib/fonts.ts` falls
back to Plus Jakarta Sans until the real font files are dropped in (TODO left in that file).

The full brand guideline is archived at `docs/brand/GSL Visual Identity Guidelines.pdf` (not served to the
web app — kept for reference only).
