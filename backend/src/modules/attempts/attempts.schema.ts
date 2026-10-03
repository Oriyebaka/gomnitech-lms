import { z } from "zod";

const LEVEL = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const saveAnswerSchema = z.object({
  questionId: OBJECT_ID,
  selectedIndex: z.number().int().min(0),
});

export const listAttemptsQuerySchema = z.object({
  assessmentId: OBJECT_ID.optional(),
  trainingId: OBJECT_ID.optional(),
  level: LEVEL.optional(),
  passed: z.coerce.boolean().optional(),
  from: DATE.optional(),
  to: DATE.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const applicationIdParamSchema = z.object({ id: OBJECT_ID });

export type SaveAnswerInput = z.infer<typeof saveAnswerSchema>;
export type ListAttemptsQuery = z.infer<typeof listAttemptsQuerySchema>;
