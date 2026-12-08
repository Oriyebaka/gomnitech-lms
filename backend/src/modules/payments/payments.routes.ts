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

// Verifying a payment now lives on the registrations module
// (GET /api/registrations/status/:reference), since what the page needs back is
// registration state, not just a transaction.
paymentsRouter.get("/fee", controller.feeHandler);
