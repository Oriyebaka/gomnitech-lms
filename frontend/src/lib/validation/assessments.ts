import { z } from "zod";

export const assessmentFormSchema = z
  .object({
    title: z.string().trim().min(2, "Title is required").max(200),
    scope: z.enum(["training", "level"]),
    trainingId: z.string().optional(),
    level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
    passMark: z.coerce.number().min(0, "0-100").max(100, "0-100"),
    durationMinutes: z.coerce.number().int().min(1, "At least 1 minute").max(480, "At most 8 hours"),
    showExplanations: z.boolean(),
    isActive: z.boolean(),
  })
  .refine((v) => (v.scope === "training" ? !!v.trainingId : !!v.level), {
    message: "Choose a training or a level",
    path: ["trainingId"],
  });

export type AssessmentFormValues = z.infer<typeof assessmentFormSchema>;

export const questionFormSchema = z
  .object({
    text: z.string().trim().min(1, "Question text is required").max(2000),
    options: z
      .array(z.object({ value: z.string().trim().max(500) }))
      .min(2)
      .max(6),
    correctIndex: z.coerce.number().int().min(0),
    explanation: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.options.filter((o) => o.value.length > 0).length >= 2, {
    message: "At least 2 options are required",
    path: ["options"],
  })
  .refine((v) => v.correctIndex < v.options.filter((o) => o.value.length > 0).length, {
    message: "Pick the correct option among the ones you've filled in",
    path: ["correctIndex"],
  });

export type QuestionFormValues = z.infer<typeof questionFormSchema>;
