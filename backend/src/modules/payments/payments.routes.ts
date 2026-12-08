import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateBody } from "../../middleware/validate";
import { authRateLimit } from "../../middleware/rateLimit";
import { initializePaymentSchema } from "./payments.schema";
import * as controller from "./payments.controller";

export const paymentsRouter = Router();

// Public — there is no account yet at this point in the flow, only the emailed
// registration token. Rate-limited like the other unauthenticated writes.
paymentsRouter.post(
  "/initialize",
  authRateLimit,
  validateBody(initializePaymentSchema),
  asyncHandler(controller.initializeHandler)
);

// No public fee endpoint: nothing on the site quotes an amount any more. The
// figure lives in REGISTRATION_FEE_NGN and is shown only by Paystack's own
// checkout, after an admin has selected the applicant.
