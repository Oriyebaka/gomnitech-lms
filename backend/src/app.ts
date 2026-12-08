import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./lib/env";
import { runWithRequestContext } from "./lib/request-context";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import { trainingsRouter } from "./modules/trainings/trainings.routes";
import { applicationsRouter } from "./modules/applications/applications.routes";
import { assessmentsRouter } from "./modules/assessments/assessments.routes";
import { attemptsAdminRouter } from "./modules/attempts/attempts.routes";
import { enrollmentsRouter } from "./modules/enrollments/enrollments.routes";
import { usersRouter } from "./modules/users/users.routes";
import { auditLogRouter } from "./modules/audit-log/audit-log.routes";
import { paymentsRouter } from "./modules/payments/payments.routes";
import { registrationsRouter } from "./modules/registrations/registrations.routes";
import { mediaRouter } from "./modules/media/media.routes";

export const app = express();

// Every real deployment target (Vercel, Render, a VPS behind nginx, …) sits
// behind exactly one reverse proxy, so req.ip needs X-Forwarded-For to mean
// anything. Without this, express-rate-limit keys every request under the
// same proxy IP (one global limit instead of per-client) and newer versions
// throw outright when they see X-Forwarded-For with trust proxy unset — and
// the audit log's `ip` column would record the proxy's IP, not the actor's.
app.set("trust proxy", 1);

app.use(helmet());
// Frontend (Vercel) and backend (Render) are two different origins, so every
// browser call crosses origins and CORS is load-bearing, not a fallback.
// Strict to one exact origin — see README "Deployment" for the preview-deploy
// tradeoff that implies.
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());

app.use((req: Request, _res: Response, next: NextFunction) => {
  runWithRequestContext({ actorId: null, ip: req.ip ?? null }, next);
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "gomnitech-lms-backend" });
});

app.use("/api/auth", authRouter);
app.use("/api/trainings", trainingsRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/assessments", assessmentsRouter);
app.use("/api/attempts", attemptsAdminRouter);
app.use("/api/enrollments", enrollmentsRouter);
app.use("/api/users", usersRouter);
app.use("/api/audit-log", auditLogRouter);
// Post-v1 registration-fee flow (see CLAUDE.md section 9): payment, then the
// registration form, then an emailed account-creation link. Both public.
app.use("/api/payments", paymentsRouter);
app.use("/api/registrations", registrationsRouter);
// Uploaded images (training cover art). GET is public, POST is staff-only.
app.use("/api/media", mediaRouter);
// Uploaded images (training covers). GET is public; POST is staff-only.


// Further module routes are mounted here as they are built (see CLAUDE.md phase 8).

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

app.use(errorHandler);
