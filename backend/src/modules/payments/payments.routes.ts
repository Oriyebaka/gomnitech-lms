import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateBody } from "../../middleware/validate";
import { authRateLimit } from "../../middleware/rateLimit";
import { initializePaymentSchema } from "./payments.schema";
import * as controller from "./payments.controller";

export const paymentsRouter = Router();

// Public — there is no account yet at this point in the flow. Rate-limited
// like signup/login (CLAUDE.md section 5) since it's an unauthenticated,
// pre-account write.
paymentsRouter.post(
  "/initialize",
  authRateLimit,
  validateBody(initializePaymentSchema),
  asyncHandler(controller.initializeHandler)
);

// Polled by the registration-form page after the Paystack redirect, and
// re-checked server-side again on actual submission — this GET is only for
// the frontend to gate/prefill the form, never trusted on its own.
paymentsRouter.get("/verify/:reference", asyncHandler(controller.verifyHandler));
