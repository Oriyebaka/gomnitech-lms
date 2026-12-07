import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateBody } from "../../middleware/validate";
import { authRateLimit } from "../../middleware/rateLimit";
import {
  submitRegistrationSchema,
  verifyRegistrationSchema,
  completeRegistrationSchema,
} from "./registrations.schema";
import * as controller from "./registrations.controller";

export const registrationsRouter = Router();

// All public — there is no account at any point in this flow until the last
// step creates one (CLAUDE.md section 9a). Rate-limited like login/password
// reset: these are unauthenticated writes, and the first one sends an email.
registrationsRouter.post(
  "/",
  authRateLimit,
  validateBody(submitRegistrationSchema),
  asyncHandler(controller.submitHandler)
);

// POST, not GET: it marks the email verified, and a GET would be fired by any
// mail client that prefetches links.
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
