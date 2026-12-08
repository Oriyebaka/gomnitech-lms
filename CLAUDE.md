# Gomnitech Solutions LMS

Training registration, entrance assessment, student portal and admin dashboard for Gomnitech Solutions Ltd.
This file is the source of truth for the build. Read it fully before writing code, and update it when decisions change.

## 1. Context

Gomnitech Solutions Ltd. offers IT support and help desk, cybersecurity (training, pentesting, GRC, SOC) and software.
The company goal is to **teach 1,000 people cybersecurity for free**, charging only a token fee for certification.
People apply on the website, take an entrance test that measures their cybersecurity level, and are placed into
beginner, intermediate or advanced classes. Training is a way to push the company's services, not the main business.

This is a **v1 scope**: applications, assessments and results only. Course content (lessons, materials, progress
tracking) is out of scope for now. Design the data model so lessons can be added later without a rewrite.

## 2. Architecture

Monorepo with two independently deployed services that talk over REST. Same pattern as the NCCF TOS portal.

```
gomnitech-lms/
  frontend/   Next.js (App Router, client-driven, TypeScript)
  backend/    Express API (TypeScript, separate process)
  prisma/     schema.prisma, seed.ts (or backend/prisma, keep it where Prisma is happiest)
  CLAUDE.md
```

No Next.js API routes, no server actions, no Mongoose.

## 3. Stack (match NCCF)

**Frontend:** Next.js 16 (App Router, TypeScript, React 19, webpack build `next build --webpack`), Tailwind CSS v4,
shadcn/ui, lucide-react, Motion (`motion/react`), TanStack Query (server state), Zustand (light client state),
React Hook Form + Zod, Recharts, `next/font`.

**Backend:** Express 4 + TypeScript (`ts-node-dev` in dev, `tsc` then `node dist/` in prod), Prisma 6 on MongoDB Atlas
(`prisma db push` only, no migrate), Zod for request validation, `jsonwebtoken` + `bcryptjs`, `nodemailer` (SMTP),
`exceljs` (exports), `multer` only if uploads are needed, `express-rate-limit`, `helmet`, `cors`.

Development machine is **Windows**. Use cross-platform scripts and avoid bash-only commands in `package.json`.

**Testing:** `@playwright/test` (frontend devDependency, added phase 2 at the user's request for live browser
automation) — specs in `frontend/e2e/`, run with `npm run test:e2e` from `frontend/`. `playwright.config.ts`
does not manage a `webServer`; it expects the dev server already running and points at it via
`PLAYWRIGHT_BASE_URL` (default `http://localhost:3000`). Admin-flow specs skip unless `E2E_ADMIN_EMAIL` and
`E2E_ADMIN_PASSWORD` are set in the shell — never commit admin credentials into specs. **Run the suite against
a production build** (`npm run build && npm run start`): a long-lived webpack dev server degrades (1.5 GB+,
multi-second renders, cache read errors) and makes navigation tests flaky; the prod build ran 22/22 in ~1 min.
Specs navigate via `e2e/helpers.ts` (`gotoReady`, `clickAndWaitForUrl`) because content is server-rendered and
visible before React hydrates, and clicks in that window are dropped by Next's router.

**Motion / "4D" effects:** built on `motion/react` only (no extra 3D libraries) — see
`src/components/motion/` (Reveal, TiltCard, CountUp) and `src/components/marketing/video-mosaic-hero.tsx`.
Every effect must check `useReducedMotion()` and degrade to static. Hero video plays only at `md+` with
no reduced-motion preference; smaller screens get the poster image, so phones don't download ~11 MB.

## 4. Brand

- Primary `#253FDA`, secondary `#1FB6A6`. Use the primary for buttons and links and the secondary for accents.
- Typeface: **Groteska** (self-host with `next/font/local` if the font files are in `frontend/public/fonts/`).
  If they are missing, use Plus Jakarta Sans as the fallback and leave a TODO.
- Logos are in `frontend/public/brand/` (SVG and PNG). Use the horizontal logo with text in the navbar and footer, and the
  square mark as the favicon. White variants go on dark backgrounds.
- The brand pattern (interlocking G/S curves) may be used as a subtle background on hero sections.
- Tone: professional, modern, clean. No emoji in the UI. Use lucide icons.
- Define colours as CSS variables/Tailwind theme tokens, not hard-coded hex values scattered in components.

**Dashboard design system** (added after the v1 phases, when the dashboard was reworked — the public site keeps
its own look and was deliberately left alone):
- The dashboard shell sits on `--canvas` (a warm sand), not the cool `--surface` the public site uses. Cards are
  colour-blocked using the `--tint-*` / `--on-*` token pairs rather than all being white; a grid of identical white
  cards on a cool grey canvas is what made the dashboard read as generic. Every tint/ink pairing was contrast-checked.
- `components/dashboard/panel.tsx` (`Panel` + `PanelHeader`) is the standard dashboard surface. Use it instead of
  retyping `rounded-3xl border bg-card …`, so radius/padding/elevation stay in one place. Panel titles wrap rather
  than truncate.
- `StatCard` takes a `tint` (not the old `tone`), an optional `badge` pill, and optional children for a small
  visual such as `ProgressDashes`.
- Charts: `SeatsChart` (bar), `RadialGauge` (radial bar), `LevelTreemap` (treemap), `WordCloud` (tag cloud),
  `DistributionChart` (histogram). Training level is **ordinal**, so it gets a sequential one-hue ramp
  (`--level-1/2/3`) with a legend, not categorical hues. That ramp was stepped against the dataviz validator to
  clear the normal-vision ΔE floor and to carry white tile labels at >= 3:1.
- A dendrogram was requested for the hierarchy view; a treemap was built instead because a dendrogram encodes
  branch distance ("what clusters with what") rather than magnitude ("where the volume is"), which is the actual
  question. The word cloud is a flex-wrapped tag cloud, not a spiral-packed d3 layout, to avoid a new dependency.
- Chart colours are read from CSS variables (`var(--primary)`, `var(--level-2)`, …), never inline hex.

## 5. Conventions (carry over from NCCF)

**Auth**
- Custom JWT + bcryptjs. No NextAuth or Clerk.
- The `authenticate` middleware **re-fetches the User from the database on every request**, so role and active state are
  always live. Never trust token claims for role.
- Roles: `SUPER_ADMIN`, `INSTRUCTOR`, `STUDENT`. Self-signup creates `STUDENT` only. Admins are created by seed or by a
  SUPER_ADMIN.
- Scope middleware injects a forced `where` per role (a student only ever sees their own rows). A client must never be able
  to widen it with query params.
- JWT is delivered as an `Authorization: Bearer` header, not a cookie — chosen in phase 2 to avoid adding
  `cookie-parser` (not in the dependency list). The frontend holds `{ token, user }` in a persisted Zustand store
  (already in the stack for "light client state") and the API client attaches the header from it.
- Token payload is just `{ sub: userId }`. No role/claims in the token — reinforces "never trust token claims."

**MongoDB and Prisma gotcha**
- A field left `undefined` at create time is **absent**, not `null`. Every `archivedAt: null` filter depends on every
  `.create()` setting `archivedAt: null` explicitly. Do this everywhere. New hand-added fields on existing documents need a
  `$runCommandRaw` backfill, not a typed `updateMany`.
- Use `@id @default(auto()) @map("_id") @db.ObjectId` for ids.
- Soft delete with `archivedAt`. No hard deletes through the API.

**Audit log**
- A Prisma `$allOperations` extension writes audit entries automatically, reading actor and IP from an AsyncLocalStorage
  request context (`lib/request-context.ts`). Do not log passwords or password hashes.

**Backend structure**
- `src/modules/<domain>/` per resource (routes, controller, schema, service).
- `src/factories/crud-route-factory.ts` is a generic CRUD router that modules build on. If the NCCF version is copied into
  the repo, adapt it instead of rewriting.
- `src/middleware/`: authenticate, requireRole, scope, audit, rate-limit, error-handler.
- Validation: Zod schemas per module on both sides. They are independent, not shared across the HTTP boundary.
- Consistent JSON error shape: `{ error: { code, message, details? } }`.

**Frontend structure**
- `src/app/(public)/`, `(portal)/` (student shell), `(dashboard)/` (admin/instructor shell), `login/`, `signup/`.
- `RequireAuth` wrapper per shell, with role checks.
- `src/lib/api/` (typed fetch client), `src/lib/validation/` (one Zod schema + form mapper per module),
  `src/components/ui/` (shadcn), `src/components/data-table/`.

**Security basics**
- `helmet`, strict CORS to `FRONTEND_URL`, rate limiting on login, signup and assessment endpoints
  (10 req / 15 min per IP in production, 100 outside it so e2e runs don't lock the dev machine out).
- Never commit secrets. `.env.example` lists names only.
- Passwords: min 8 characters, bcrypt cost 12.

## 6. Data model (Prisma, MongoDB)

All models have `id`, `createdAt`, `updatedAt` and `archivedAt` (set to `null` on create).

- **User**: name, email (unique), phone, passwordHash, role, isActive, lastLoginAt, passwordResetTokenHash
  (optional), passwordResetExpiresAt (optional) — the reset fields were added in phase 2, not in the original
  spec, to back the forgot/reset-password flow (store a hash of the token, not the raw value).
- **Training**: title, slug (unique), description, level (BEGINNER | INTERMEDIATE | ADVANCED), coverImage, startDate,
  capacity (optional), isActive
- **Application**: userId, trainingId, levelSelected, motivation, status
  (PENDING | ASSESSMENT_PENDING | ASSESSED | ACCEPTED | REJECTED | WAITLISTED), reviewedById, reviewNote.
  Rules (phase 4): one live application per user per training (a REJECTED one doesn't count, so they may
  reapply). Staff decisions are ACCEPTED / REJECTED / WAITLISTED; ACCEPTED and REJECTED are final, WAITLISTED can
  still be decided. Accepting creates the `Enrollment` (ACTIVE) if one doesn't exist. Emails failing never roll
  back the change — they're logged.
- **Assessment**: title, trainingId (optional, or level), passMark (percentage), durationMinutes, isActive,
  showExplanations (phase 5 addition, default false — gates section 7's "show explanations only if the admin
  enables that")
- **Question**: assessmentId, text, options (string array, 2 to 6), correctIndex, order, explanation (optional)
- **Attempt**: userId, applicationId, assessmentId, answers (Json), score, percentage, passed, startedAt, submittedAt,
  status (IN_PROGRESS | SUBMITTED | EXPIRED)
- **Enrollment**: userId, trainingId, status (ACTIVE | COMPLETED | WITHDRAWN), enrolledAt
- **AuditLog**: actorId, action, model, recordId, ip, diff (Json), createdAt

Later (not now): Lesson, Material, Progress, Certificate. Keep `Enrollment` as the join point for them.

## 7. Assessment rules (important)

- Grading happens **only on the server**. The API must never send `correctIndex` or explanations to the client before
  submission.
- The time limit is enforced server-side using `startedAt + durationMinutes`. Late submissions are marked EXPIRED or scored on
  answers saved before the deadline.
- One attempt per application unless an admin resets it.
- Shuffle question and option order per attempt, stored on the attempt so refreshes do not reshuffle.
- After submission, the student sees their score and pass or fail. Show explanations only if the admin enables that.
- Result feeds the application: passing moves it to ASSESSED, and an admin then accepts, rejects or waitlists.
- Admins and instructors can bulk-import questions from CSV.

**Phase 5 implementation of the above** (section 7 describes the rules; this is the concrete state machine):
- An assessment matches an application by `trainingId` first, falling back to a level-wide assessment
  (`trainingId: null`, matching `levelSelected`) if no training-specific one is active. If neither exists, the
  application has no assessment gate — admins decide straight off PENDING.
- `Application.status`: PENDING → (student starts the attempt) → ASSESSMENT_PENDING → (student submits, pass
  *or* fail — "assessed" means completed, not passed) → ASSESSED → admin decision. Admin `decide()` (phase 4)
  now accepts both PENDING and ASSESSED as its starting point, since an application with no matching assessment
  never leaves PENDING on its own.
- The "assessment ready" email (listed in section 8) sends at application-creation time, right after
  "application received," if a matching assessment was found.
- Shuffle is stored as `{ questionIds: string[], options: Record<questionId, number[]> }` on `Attempt.questionOrder`
  — `options[id]` maps shuffled position → original option index. `Attempt.answers` stores the student's
  selected *shuffled* index per question (the client never has the original mapping to send anything else).
  Grading translates shuffled → original via that map before comparing to `correctIndex`.
- No cron job for expiry: every read or write on an `IN_PROGRESS` attempt first checks `now > startedAt +
  durationMinutes`; if so it grades on whatever `answers` exist and finalizes as EXPIRED before continuing.
- Admin reset (phase 7's "admin resets it") archives the existing `Attempt` and reverts `Application.status` to
  PENDING so the student can start fresh via the same start-attempt endpoint.
- `saveAnswer` writes a single answer with `prisma.$runCommandRaw` doing an atomic Mongo `$set` on
  `answers.<questionId>`, not a typed `prisma.attempt.update({ data: { answers } })`. A typed update reads the
  whole `answers` object into Node and writes it back; two answers saved back-to-back (a student clicking through
  a short test, or the frontend's own autosave-on-click) can both read the same pre-write state and the second
  write silently discards the first answer. Caught via Playwright: a two-question attempt graded 1/2 even though
  both answers were visibly selected before submit. Same hazard as the "field left `undefined` is absent" gotcha
  above — treat any partial update to a Prisma `Json` field on MongoDB as a potential lost-write unless it's
  either atomic at the Mongo level or guaranteed single-writer.

## 8. Scope for v1

**Public site:** home, about, services, trainings list (from the database), training detail, apply, login, signup, contact.
Port the existing copy from the old PHP site (see section 10).

**Student portal:** dashboard (application status), apply to a training, take assessment, view results,
view enrollments, edit profile and change password.

**Admin dashboard (SUPER_ADMIN, INSTRUCTOR):**
- Trainings CRUD (with cover image path).
- Assessments and questions CRUD, plus CSV import.
- Applications table with filters (training, level, status, date) and accept, reject, waitlist actions with a note.
- Results table with score distribution chart.
- Users list (activate or deactivate, change role: SUPER_ADMIN only).
- Excel export for applications and results.
- Audit log viewer (SUPER_ADMIN only).

**Emails (nodemailer):** application received, assessment ready, decision (accepted, rejected or waitlisted),
password reset.

**Out of scope for v1:** lessons, video, certificates, payments, SMS, PWA, live classes.

## 9. Build phases

Work one phase at a time. After each phase: run typecheck and lint, start both servers, and report what works and what to
test before moving on.

1. **Scaffold:** monorepo, TypeScript configs, Prisma schema, Atlas connection singleton, env handling, seed
   (SUPER_ADMIN plus 3 sample trainings plus one sample assessment), Tailwind theme with brand tokens, base layouts.
2. **Auth:** signup, login, JWT, authenticate, requireRole, scope, RequireAuth, password reset email.
3. **Public site:** all public pages, trainings pulled from the API.
4. **Applications:** apply flow, student view of status, admin applications table with actions and emails.
5. **Assessments:** admin CRUD plus CSV import, student test-taking, server-side grading, results.
6. **Student portal polish:** dashboard, enrollments, profile.
7. **Admin extras:** exports, charts, audit log viewer, user management.
8. **Hardening:** rate limits, error handling, empty and loading states, mobile pass, `.env.example`, README, deployment notes
   (two long-running Node processes on Hostinger, no Docker needed).

**Phases 6–8 implementation notes:**
- Phase 6 added `Enrollment` read access (`GET /api/enrollments/mine`, student-scoped) and self-service profile
  endpoints on the existing auth module (`PATCH /api/auth/me`, `POST /api/auth/change-password`) rather than a
  separate users-facing module — `users` (phase 7) is the *admin* management module and is a different thing.
- Phase 7 also built admin Trainings CRUD (`/admin/trainings`), which section 8 lists under the admin dashboard
  but which no phase had explicitly scheduled — folded into phase 7 since the nav slot already existed
  (`ready: false`) and it's core, not an extra. Slug is generated from the title on create and is immutable on
  update (existing public links must keep working). Admin exports (`GET /api/applications/export`,
  `GET /api/attempts/export`) reuse the same filters as their list endpoints via a shared `build…Where()` helper,
  unpaginated, streamed as `.xlsx` through `lib/excel-export.ts`.
- Phase 8: `authRateLimit` — previously only wired to the 4 auth routes despite its own comment claiming
  assessment endpoints too — is now also applied to `POST /applications/:id/attempt` (starting an attempt).
  Deliberately *not* applied to `PATCH .../attempt/answer`: a student legitimately fires many of those in quick
  succession while actually taking a timed test, and rate-limiting that would break real usage, not just abuse.
  Added root `not-found.tsx` and `error.tsx` (chrome-free — the root layout has no header/footer of its own,
  those live inside `(public)/layout.tsx`), and `MulterError` handling in `errorHandler.ts` (CSV import
  previously fell through to a generic 500 on an oversized file). `frontend/.env.example` was missing entirely
  despite the README already instructing `copy .env.example .env.local`.
- **Deployment target changed after phase 8 shipped** — four times so far. First to Vercel (frontend) + Render
  (backend) instead of the Hostinger VPS this phase's notes originally assumed; then, to avoid paying for or
  operating a second platform, to **both as separate Vercel projects from this one repo** (Root Directory
  `frontend` and `backend` respectively); then to **one Vercel project with two services** (see that sub-point
  below); then back to **Vercel (frontend) + Render (backend)** — the user couldn't get the two-service Vercel
  setup to deploy, so the simpler, previously-working split was restored rather than debugged further. See
  README "Deployment" for the actual steps currently in force.
  - The backend is no longer *only* a persistent process. `backend/src/server.ts` (`app.listen()`) still exists
    and is still what local dev and any future VPS deploy uses — but the Vercel backend project instead uses
    `backend/api/index.ts`, which exports the Express `app` directly as a serverless function handler (an Express
    app's call signature already matches what Vercel expects, no adapter needed), with a `/(.*)` rewrite
    to it so Express's own internal routing is unchanged. `package.json` gained
    `postinstall: prisma generate` — serverless platforms don't call `db:generate` for you, and unlike the
    Render path this one didn't need a devDependencies build-command workaround (Vercel installs them by default).
  - Going serverless surfaced two real bugs that would have existed on Render too, just less obviously:
    `app.set("trust proxy", 1)` was missing — every deploy target sits behind a reverse proxy, so without it
    `req.ip` is wrong, express-rate-limit keys all requests under one proxy IP instead of per-client (or, on
    newer versions, throws outright), and the audit log's `ip` column would've recorded the proxy, not the actor.
    Also added a `globalThis`-cached Prisma client (`lib/prisma.ts`) — harmless on a persistent process (the
    module only loads once anyway) but prevents a burst of concurrent cold starts from each opening their own
    MongoDB connection pool.
  - Accepted, not fixed: the rate limiter's in-memory store doesn't survive across serverless instances, so it's
    no longer a reliable *global* limit on Vercel — see README for why that's an acceptable tradeoff here and
    what would actually fix it (a shared store, which is a third service).
  - **Then collapsed to one Vercel project using services** (root `vercel.json`, `services: { backend, frontend }`).
    Both still build independently; a top-level rewrite sends `/api/(.*)` to the backend service and `/(.*)` to
    the frontend, so the whole app lives on one domain. `backend/vercel.json` was deleted and its rewrite moved
    into the backend service block — Vercel doesn't document whether a nested `vercel.json` inside a service root
    is still honoured, so the ambiguity is removed rather than relied on. The backend service sets no `framework`
    (its preset's entrypoint rules are undocumented; the per-service `entrypoint` key is the escape hatch if a
    build goes wrong).
    - This made the **CORS preview-deploy problem disappear** instead of being accepted: the API is same-origin
      with the site, so browser calls never preflight and a preview deploy carries its own API. `cors()` stays
      in `app.ts` for the split-origin setups only (two-terminal local dev, the VPS path).
    - `NEXT_PUBLIC_API_URL` is now an **override, not a requirement**: `lib/api/client.ts` defaults to an empty
      base so its already-absolute `/api/...` paths are same-origin. Set it only for split-origin setups.
    - **No service bindings.** A binding injects a target's internal URL into the *calling* service's functions,
      and resolves at runtime in functions only — not at build time, not in middleware, and not in the browser.
      Every frontend→backend call here is a browser `fetch` (client-driven by design, see section 2: no Next API
      routes, no server actions), so there is no server-to-server call to bind and the backend must be public.
      Add a binding on the frontend service the day a server component or route handler calls the API.
    - `/health` is now mounted at `/api/health` as well, since only `/api/*` routes to the backend service.
  - **Superseded.** The services setup above never got a working deploy, so it was reverted rather than debugged
    further: root `vercel.json` and `backend/api/index.ts` were deleted, and `backend/render.yaml` restored
    (same shape as the earlier Render config, recovered from git history). `backend/src/app.ts` is back to a
    single `/health` route and `cors()` is load-bearing again, not a split-origin fallback — the two services are
    genuinely cross-origin now. `frontend/src/lib/api/client.ts` no longer defaults to an empty (same-origin)
    base; `NEXT_PUBLIC_API_URL` must be set to the Render URL in both local dev and the Vercel project. The
    CORS/preview-deploy tradeoff this section's earlier Vercel-only passage described is back in effect: see
    README "Deployment".

## 9a. Post-v1: registration-fee flow (replaces self-service apply + the assessment gate)

Added after phase 9 shipped, at the user's explicit request — this **reopens two things section 8 marked out of
scope for v1** (payments, and storing applicant data outside the database). Noted here rather than silently
changed, per section 12's rule to say so and update this file when a decision changes.

**Form first, manual selection, payment last.** The order was inverted once (from pay-first to form-first), then
changed again: payment is no longer part of self-service at all. The registration form is free and open to
everyone — "the first is taking everybody." An admin then **manually selects** applicants, and only at that point
is a congratulations email sent carrying the payment link. **No amount is quoted anywhere on the public site**,
and no applicant hears about a fee until a human has chosen them.

**What changed, end to end:**
- Self-signup is gone. `POST /api/auth/signup` and the public `/signup` page no longer exist. The only way to get
  a `STUDENT` account is to be selected, pay, and set a password.
- The entrance-assessment gate is dropped for this flow. The existing Assessment/Question admin CRUD and the
  attempt-taking flow (sections 6–7) are untouched and still reachable; they're just never triggered
  automatically. An admin can still attach one manually if ever wanted.
- The registration form's content (name, phone, PC/internet access, motivation) is written to a Google Sheet,
  **not MongoDB** — a deliberate exception to the usual "everything lives in Mongo" assumption. What *is* in
  Mongo is the minimum needed to make the rest of the app work:
  - `Application` has an optional `paymentReference` (cross-reference only; `motivation` stays `null` — the real
    content is in the Sheet).
  - A `Registration` model holds name, email, phone, trainingId, levelSelected, `sheetRowNumber`, plus the
    lifecycle timestamps `selectedAt`/`selectedById`, `emailVerifiedAt`, `paidAt`, `consumedAt`, and a nullable
    `tokenHash`/`expiresAt`. It is infrastructure, not "the form," so it doesn't conflict with "stored in
    Sheets, not in our database."
- **The old authenticated `POST /api/applications` endpoint was removed outright** — it would have let an
  existing `STUDENT` apply to a second training without paying.

**New flow, concretely:**
1. `/apply` (public, no login) — the whole registration form. `POST /api/registrations` appends the row to Sheets
   and creates a `Registration`. **It sends no email and quotes no fee.** The applicant is told on-screen:
   "Registration submitted — we'll email you with an update."
2. **`/admin/registrations`** (staff) — everyone who submitted, filterable by Awaiting selection / Selected /
   Paid, with the stage derived from the row's timestamps rather than stored as a status column.
   "Select & send link" (`POST /api/registrations/:id/select`) issues the token, stamps `selectedAt`, and emails
   the congratulations message. Re-selecting an unpaid applicant re-sends with a fresh token, which is the
   obvious thing to want when a message is lost.
3. `/verify-email?token=...` — the "Congratulations, you've been selected" page. Loading it `POST`s
   `/api/registrations/verify`, marking `emailVerifiedAt`, then offers a Pay button.
   `POST /api/payments/initialize` takes only the token and redirects to Paystack's hosted checkout.
4. Paystack redirects to `/create-account?reference=...`. `GET /api/registrations/status/:reference` verifies
   payment and reports whether a password is needed. `POST /api/registrations/complete` **re-verifies payment
   server-side again**, records `paidAt`, writes `Paid` back to the Sheet row, then creates the `User` +
   `Application` (`PENDING`) and logs them in — or, for an email that already has an account, just creates the
   `Application`.

**Decisions worth not re-litigating:**
- **One emailed link, not two.** The email presents a single tokenised URL rather than a separate "verify" link
  and "pay" link. Two links means a user who clicks pay first hits a dead end and has to go back to the inbox;
  one link cannot be done out of order. `startRegistrationPayment` still refuses a token whose
  `emailVerifiedAt` is unset, so the ordering is enforced server-side and not merely by page flow.
- **`Registration.paymentReference` is not `@unique`.** It is null until they click Pay, and MongoDB's unique
  index treats every missing/null value as identical, so the index would collide across all unpaid rows — the
  same gotcha section 5 documents, and the same reason `Application.paymentReference` isn't unique either.
- **The Paystack callback resolves the registration from `metadata.registrationId`, not by matching
  `paymentReference`.** Someone who clicks Pay twice has two live references and the row stores only the
  newest; the metadata always points at the right registration either way.
- **Link TTL is 30 days**, not the old 72 hours. The link is now the only route to the payment step, so a short
  expiry would strand exactly the person this programme exists for. Re-submitting the form issues a fresh link.
- **Re-submitting the form is a supported recovery path**, not an error. It reuses the unconsumed `Registration`
  for that email + training, re-points it at the newest Sheet row, and issues a new token. If they had already
  paid but never set a password, it emails the `/create-account` link instead of asking them to pay twice —
  which is also the mitigation for someone closing the tab on the Paystack redirect.
- **The Sheet append is fatal; the Sheet payment write-back is not.** The append is the only record of the form,
  so a failure must surface as a 502. `markRowPaid()` is a convenience for staff — Mongo's `paidAt` is the
  system of record — so it logs and swallows rather than failing the request the applicant is mid-way through.
- **No amount appears anywhere on the site, and there is no public fee endpoint.** `GET /api/payments/fee` was
  removed along with every "₦25,000 / administrative & certificate fee / token fee" phrase. `REGISTRATION_FEE_NGN`
  is backend-only config used to charge Paystack; the figure is shown to the applicant by Paystack's own hosted
  checkout, after selection. `GET /api/payments/verify/:reference` was also removed — the final page needs
  registration state, not just a transaction.
- **`Registration.tokenHash` is nullable and therefore not `@unique`.** It only exists once an admin selects
  someone, and MongoDB's unique index treats every null as identical, so it would collide across every
  unselected row. `getRegistrationByToken` uses `findFirst`, not `findUnique`, for the same reason.
- **The selection email is allowed to fail the request.** Unlike "application received", that email *is* the
  mechanism — if it silently fails the applicant never learns they were selected — so it is not wrapped in the
  usual log-and-continue.
- **`scripts/backfill-registration-fields.ts`** exists because adding `selectedAt` left existing rows *missing*
  the field rather than null, and a Prisma `selectedAt: null` filter does not match a missing field on MongoDB
  (section 5's gotcha, hit for real). Without the backfill the admin page's default "Awaiting selection" filter
  silently hid every pre-existing applicant. Run it once after deploying.
- Pages using `AuthShell` (a full-screen two-column layout) live at the app root, not inside `(public)` with its
  header and footer — hence `/verify-email` and `/create-account` rather than `/apply/...`.

**New dependencies:** `googleapis` (backend) — official Google API client for the Sheets integration. No new
frontend dependency for Paystack: it's the hosted-checkout ("Standard") integration, called via plain `fetch`
against Paystack's REST API server-side (`lib/paystack.ts`), so only a secret key is needed, never a public key
or SDK in the browser.

**New env vars** (backend, all optional like `SMTP_*` — missing ones 503 the relevant route instead of crashing
the app at boot): `PAYSTACK_SECRET_KEY`, `REGISTRATION_FEE_NGN` (default `25000`), `GOOGLE_SHEETS_SPREADSHEET_ID`,
`GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`. See README "Payment & registration setup"
for how to obtain each.

**Known follow-up work, not done in this pass:**
- `frontend/e2e/*.spec.ts` still exercise the old self-signup and direct-apply flows and will fail or need
  rewriting against the current one (form → verify → pay → set password → dashboard). Not attempted — a Paystack
  test transaction and a test Google Sheet would be needed to automate it end to end.
- **No Paystack webhook.** If someone pays and then never returns to `/create-account`, no account is created
  until they come back (via the `/verify-email` link, which detects a paid registration and routes to the
  password step, or by re-submitting the form, which re-sends that link). A webhook on `charge.success` would
  close this properly and is the single highest-value follow-up if real money starts moving.
- **No refund path**, unchanged — though the risk is much lower now that payment only happens *after* selection,
  rather than before a decision was made.
- No refund logic exists for a rejected/waitlisted applicant who already paid — not asked for, flagging it as a
  real gap since money changes hands before a decision is made.
- A few secondary pages still say "entrance assessment" (`app/layout.tsx`'s meta description,
  `(public)/trainings`, `(public)/contact`) and are worth a pass.

## 10. Assets and content to port

From the old PHP prototype (`gomnitech_lms.zip`), reuse:
- `public/assets/logo*.svg` (brand logo variants)
- `public/assets/images/trainings/` (career-accelerator, cybersecurity, ethical-hacking, network-security,
  security-operations `.jpg`)
- Page copy from `app/views/pages/` (home, about, services, training). Rewrite the markup in React and keep the wording.
- The old prototype's router, database classes and Tailwind CDN setup are **not** to be reused.

## 11. Environment variables

Backend: `PORT`, `NODE_ENV`, `FRONTEND_URL`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `SEED_SUPER_ADMIN_EMAIL`,
`SEED_SUPER_ADMIN_PASSWORD`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.

Frontend: `NEXT_PUBLIC_API_URL`.

## 12. Working agreement

- Ask before adding a dependency that is not listed above.
- Prefer small, reviewable commits with clear messages.
- Do not invent features outside the v1 scope. Note ideas in a `docs/backlog.md` instead.
- When something in this file conflicts with the code or a better approach appears, say so and update this file.
