import { z } from "zod";

// Independent from the backend schema by design (CLAUDE.md section 5).
// Step 1 of the post-v1 apply flow — collects just enough to start a Paystack
// transaction. The full registration form (motivation, PC/internet access) is
// a separate step after payment — see lib/validation/registrations.ts.

export const startApplicationSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
  trainingId: z.string().min(1, "Choose a training"),
  levelSelected: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"], {
    errorMap: () => ({ message: "Choose the level you're applying for" }),
  }),
});

export type StartApplicationFormValues = z.infer<typeof startApplicationSchema>;
