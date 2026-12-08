import { z } from "zod";

// Independent from the backend schema by design (CLAUDE.md section 5).
// Step 1 of the flow (CLAUDE.md section 9a): the whole registration form, free
// and open to everyone. Payment happens afterwards, from the emailed link.

export const registrationFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
  trainingId: z.string().min(1, "Choose a training"),
  levelSelected: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"], {
    errorMap: () => ({ message: "Choose the level you're applying for" }),
  }),
  hasInternetAccess: z.enum(["yes", "no"], { errorMap: () => ({ message: "Let us know" }) }),
  hasPC: z.enum(["yes", "no"], { errorMap: () => ({ message: "Let us know" }) }),
  motivation: z.string().trim().min(20, "Tell us a bit more — at least 20 characters").max(2000),
});

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>;

// Final step, shown once a payment is confirmed.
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
