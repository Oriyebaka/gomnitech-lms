import rateLimit from "express-rate-limit";
import { env } from "../lib/env";

// Applied to login/signup/password-reset/assessment endpoints per CLAUDE.md
// section 5 (Security basics). Looser outside production so e2e runs and manual
// testing on one machine don't lock themselves out.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === "production" ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many attempts. Please try again later." } },
});
