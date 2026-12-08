import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { validateBody, validateQuery } from "../../middleware/validate";
import { authRateLimit } from "../../middleware/rateLimit";
import {
  submitRegistrationSchema,
  verifyRegistrationSchema,
  completeRegistrationSchema,
  listRegistrationsQuerySchema,
} from "./registrations.schema";
import * as controller from "./registrations.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

export const registrationsRouter = Router();

// Public — the free registration form. Rate-limited like the other
// unauthenticated writes. Sends no email and quotes no fee: an admin selects
// manually first (CLAUDE.md section 9a).
registrationsRouter.post(
  "/",
  authRateLimit,
  validateBody(submitRegistrationSchema),
  asyncHandler(controller.submitHandler)
);

// Staff — the manual selection step. Must be declared before "/:id/..." style
// public routes below would ever shadow it.
registrationsRouter.get(
  "/",
  authenticate,
  requireRole(...STAFF),
  validateQuery(listRegistrationsQuerySchema),
  asyncHandler(controller.listHandler)
);
registrationsRouter.post(
  "/:id/select",
  authenticate,
  requireRole(...STAFF),
  asyncHandler(controller.selectHandler)
);

// Public, reached only with the emailed token. POST, not GET: it marks the
// email verified, and a GET would be fired by any mail client that prefetches
// links.
registrationsRouter.post(
  "/verify",
  authRateLimit,
  validateBody(verifyRegistrationSchema),
  asyncHandler(controller.verifyHandler)
);

// Read-only payment check used to render the final step. Not rate-limited with
// authRateLimit: the page may retry it a few times while Paystack settles.
registrationsRouter.get("/status/:reference", asyncHandler(controller.statusHandler));

registrationsRouter.post(
  "/complete",
  authRateLimit,
  validateBody(completeRegistrationSchema),
  asyncHandler(controller.completeHandler)
);
