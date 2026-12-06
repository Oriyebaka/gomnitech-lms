import { z } from "zod";

// Independent from the backend schema by design (CLAUDE.md section 5).
// Step 2 of the post-v1 apply flow, shown only after a confirmed payment.

export const registrationFormSchema = z.object({
  hasInternetAccess: z.enum(["yes", "no"], { errorMap: () => ({ message: "Let us know" }) }),
  hasPC: z.enum(["yes", "no"], { errorMap: () => ({ message: "Let us know" }) }),
  motivation: z.string().trim().min(20, "Tell us a bit more — at least 20 characters").max(2000),
});

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>;

export const createAccountSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type CreateAccountFormValues = z.infer<typeof createAccountSchema>;
