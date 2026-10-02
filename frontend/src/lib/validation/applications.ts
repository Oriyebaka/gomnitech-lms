import { z } from "zod";

// Independent from the backend schema by design (CLAUDE.md section 5).

export const applySchema = z.object({
  trainingId: z.string().min(1, "Choose a training"),
  levelSelected: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"], {
    errorMap: () => ({ message: "Choose the level you're applying for" }),
  }),
  motivation: z.string().trim().min(20, "Tell us a bit more — at least 20 characters").max(2000),
});

export const decisionSchema = z.object({
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters").optional(),
});

export type ApplyFormValues = z.infer<typeof applySchema>;
export type DecisionFormValues = z.infer<typeof decisionSchema>;
