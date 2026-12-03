import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateBody } from "../../middleware/validate";
import { authRateLimit } from "../../middleware/rateLimit";
import { submitRegistrationSchema, redeemInviteSchema } from "./registrations.schema";
import * as controller from "./registrations.controller";

export const registrationsRouter = Router();

// Both public — there is no account at the point either of these runs.
registrationsRouter.post(
  "/",
  authRateLimit,
  validateBody(submitRegistrationSchema),
  asyncHandler(controller.submitHandler)
);
registrationsRouter.post(
  "/redeem",
  authRateLimit,
  validateBody(redeemInviteSchema),
  asyncHandler(controller.redeemHandler)
);
