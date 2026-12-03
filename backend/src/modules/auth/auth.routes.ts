import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateBody } from "../../middleware/validate";
import { authenticate } from "../../middleware/authenticate";
import { authRateLimit } from "../../middleware/rateLimit";
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "./auth.schema";
import * as authController from "./auth.controller";

export const authRouter = Router();

// Self-signup removed (post-v1 — see CLAUDE.md section 9): accounts are now
// created only via modules/registrations' emailed invite link, which runs
// after payment and the registration form. See registrations.routes.ts.
authRouter.post("/login", authRateLimit, validateBody(loginSchema), asyncHandler(authController.loginHandler));
authRouter.post(
  "/forgot-password",
  authRateLimit,
  validateBody(forgotPasswordSchema),
  asyncHandler(authController.forgotPasswordHandler)
);
authRouter.post(
  "/reset-password",
  authRateLimit,
  validateBody(resetPasswordSchema),
  asyncHandler(authController.resetPasswordHandler)
);
authRouter.get("/me", authenticate, asyncHandler(authController.meHandler));
authRouter.patch(
  "/me",
  authenticate,
  validateBody(updateProfileSchema),
  asyncHandler(authController.updateProfileHandler)
);
authRouter.post(
  "/change-password",
  authenticate,
  validateBody(changePasswordSchema),
  asyncHandler(authController.changePasswordHandler)
);
