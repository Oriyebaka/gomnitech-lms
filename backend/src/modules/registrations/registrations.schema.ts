import { z } from "zod";

const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

// Step 1 — the free, public registration form. Open to everyone; payment comes
// afterwards and is what filters applicants (CLAUDE.md section 9a).
export const submitRegistrationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().min(7).max(20),
  trainingId: OBJECT_ID,
  levelSelected: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  hasInternetAccess: z.boolean(),
  hasPC: z.boolean(),
  motivation: z.string().trim().min(20, "Tell us a bit more — at least 20 characters").max(2000),
});

// Staff list, for the manual selection step.
export const listRegistrationsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  trainingId: OBJECT_ID.optional(),
  status: z.enum(["SUBMITTED", "SELECTED", "PAID"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// Step 2 — the link from the selection email. Verifies the email and returns
// what the payment page needs to render.
export const verifyRegistrationSchema = z.object({
  token: z.string().min(1),
});

// Step 4 — back from Paystack. `password` is required only when the paying
// email has no account yet; the service decides and rejects a missing one.
export const completeRegistrationSchema = z.object({
  reference: z.string().min(1),
  password: z.string().min(8).max(72).optional(),
});

export type ListRegistrationsQuery = z.infer<typeof listRegistrationsQuerySchema>;
export type SubmitRegistrationInput = z.infer<typeof submitRegistrationSchema>;
export type VerifyRegistrationInput = z.infer<typeof verifyRegistrationSchema>;
export type CompleteRegistrationInput = z.infer<typeof completeRegistrationSchema>;
