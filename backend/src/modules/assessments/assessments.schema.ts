import { z } from "zod";

const LEVEL = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createAssessmentSchema = z
  .object({
    title: z.string().trim().min(2).max(200),
    trainingId: OBJECT_ID.nullable().optional(),
    level: LEVEL.nullable().optional(),
    passMark: z.number().min(0).max(100),
    durationMinutes: z.number().int().min(1).max(480),
    isActive: z.boolean().optional(),
    showExplanations: z.boolean().optional(),
  })
  .refine((v) => v.trainingId || v.level, {
    message: "Provide a trainingId or a level",
    path: ["trainingId"],
  });

export const updateAssessmentSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  trainingId: OBJECT_ID.nullable().optional(),
  level: LEVEL.nullable().optional(),
  passMark: z.number().min(0).max(100).optional(),
  durationMinutes: z.number().int().min(1).max(480).optional(),
  isActive: z.boolean().optional(),
  showExplanations: z.boolean().optional(),
});

export const listAssessmentsQuerySchema = z.object({
  trainingId: OBJECT_ID.optional(),
  level: LEVEL.optional(),
  isActive: z.coerce.boolean().optional(),
});

export const questionBodySchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
    options: z.array(z.string().trim().min(1).max(500)).min(2, "At least 2 options are required").max(6, "At most 6 options are allowed"),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.correctIndex < v.options.length, {
    message: "correctIndex must reference one of the options",
    path: ["correctIndex"],
  });

export const updateQuestionSchema = z.object({
  text: z.string().trim().min(1).max(2000).optional(),
  options: z.array(z.string().trim().min(1).max(500)).min(2).max(6).optional(),
  correctIndex: z.number().int().min(0).optional(),
  explanation: z.string().trim().max(2000).nullable().optional(),
});

export const reorderQuestionsSchema = z.object({
  questionIds: z.array(OBJECT_ID).min(1),
});

export const idParamSchema = z.object({ id: OBJECT_ID });
export const nestedIdParamSchema = z.object({ id: OBJECT_ID, questionId: OBJECT_ID });

export type CreateAssessmentInput = z.infer<typeof createAssessmentSchema>;
export type UpdateAssessmentInput = z.infer<typeof updateAssessmentSchema>;
export type ListAssessmentsQuery = z.infer<typeof listAssessmentsQuerySchema>;
export type QuestionBodyInput = z.infer<typeof questionBodySchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
