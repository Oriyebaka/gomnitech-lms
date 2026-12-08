import { z } from "zod";

// The payment step is reached only through the emailed verify-and-pay link, so
// the token is the whole input — name/email/training all come off the stored
// Registration rather than being re-posted by the browser (CLAUDE.md section 9a).
export const initializePaymentSchema = z.object({
  token: z.string().min(1),
});

export type InitializePaymentInput = z.infer<typeof initializePaymentSchema>;
