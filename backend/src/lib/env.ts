import "dotenv/config";
import { z } from "zod";

// dotenv turns a bare `KEY=` into "", and .env.example deliberately ships
// several keys blank, so every optional var has to read "" as "not set".
// Without this, copying .env.example and filling in only the values you have
// refuses to boot — z.string().email() rejects "" — and, worse,
// z.coerce.number() happily turns "" into 0, which would have made
// REGISTRATION_FEE_NGN a free registration.
function blankAsUnset<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((value) => (value === "" ? undefined : value), schema);
}

const envSchema = z.object({
  PORT: blankAsUnset(z.coerce.number().default(4000)),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  FRONTEND_URL: z.string().url(),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  SEED_SUPER_ADMIN_EMAIL: blankAsUnset(z.string().email().optional()),
  SEED_SUPER_ADMIN_PASSWORD: blankAsUnset(z.string().min(8).optional()),

  SMTP_HOST: blankAsUnset(z.string().optional()),
  SMTP_PORT: blankAsUnset(z.coerce.number().optional()),
  SMTP_USER: blankAsUnset(z.string().optional()),
  SMTP_PASSWORD: blankAsUnset(z.string().optional()),
  SMTP_FROM: blankAsUnset(z.string().optional()),

  // Registration-fee flow (post-v1 — see CLAUDE.md section 9). Optional, like
  // SMTP_*: missing in dev shouldn't block the whole app from starting, but
  // lib/paystack.ts and lib/sheets.ts throw a clear 503 if a route needs one
  // of these and it isn't set.
  PAYSTACK_SECRET_KEY: blankAsUnset(z.string().optional()),
  REGISTRATION_FEE_NGN: blankAsUnset(z.coerce.number().positive().default(25000)),
  GOOGLE_SHEETS_SPREADSHEET_ID: blankAsUnset(z.string().optional()),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: blankAsUnset(z.string().email().optional()),
  // Paste the service account JSON's "private_key" value verbatim (its \n
  // escapes are converted back to real newlines in lib/sheets.ts).
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: blankAsUnset(z.string().optional()),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration — check backend/.env against .env.example");
}

export const env = parsed.data;
