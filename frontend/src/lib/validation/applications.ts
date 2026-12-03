import { z } from "zod";

// Independent from the backend schema by design (CLAUDE.md section 5).
// The pre-payment apply form and the post-payment registration form now live
// in lib/validation/payments.ts and lib/validation/registrations.ts — see
// CLAUDE.md section 9.

export const decisionSchema = z.object({
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters").optional(),
});

export type DecisionFormValues = z.infer<typeof decisionSchema>;
