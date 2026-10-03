import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { authRateLimit } from "../../middleware/rateLimit";
import { validateBody, validateQuery } from "../../middleware/validate";
import { listAttemptsQuerySchema, saveAnswerSchema } from "./attempts.schema";
import * as controller from "./attempts.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

/**
 * Mounted at /api/applications/:id/attempt (mergeParams) — the caller
 * (applications.routes.ts) already applies `authenticate` before this.
 */
export const attemptRouter = Router({ mergeParams: true });

// Rate-limited like the other one-shot auth-adjacent actions (CLAUDE.md section 5)
// — this is the "assessment endpoint" that comment refers to. Not applied to
// /answer: a student legitimately fires many of those in quick succession while
// actually taking a timed test.
attemptRouter.post("/", authRateLimit, requireRole("STUDENT"), asyncHandler(controller.startHandler));
attemptRouter.get("/", asyncHandler(controller.getHandler)); // owner student or staff — checked in the service
attemptRouter.patch(
  "/answer",
  requireRole("STUDENT"),
  validateBody(saveAnswerSchema),
  asyncHandler(controller.saveAnswerHandler)
);
attemptRouter.post("/submit", requireRole("STUDENT"), asyncHandler(controller.submitHandler));
attemptRouter.patch("/reset", requireRole(...STAFF), asyncHandler(controller.resetHandler));

/** Mounted at /api/attempts — admin results listing. */
export const attemptsAdminRouter = Router();

attemptsAdminRouter.use(authenticate);
attemptsAdminRouter.get(
  "/",
  requireRole(...STAFF),
  validateQuery(listAttemptsQuerySchema),
  asyncHandler(controller.listHandler)
);
attemptsAdminRouter.get("/stats", requireRole(...STAFF), asyncHandler(controller.statsHandler));
attemptsAdminRouter.get(
  "/export",
  requireRole(...STAFF),
  validateQuery(listAttemptsQuerySchema),
  asyncHandler(controller.exportHandler)
);
