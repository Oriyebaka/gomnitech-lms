import { z } from "zod";

const LEVEL = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const listTrainingsQuerySchema = z.object({
  level: LEVEL.optional(),
});

export const createTrainingSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(5000),
  level: LEVEL,
  coverImage: z.string().trim().max(500).optional(),
  startDate: z.coerce.date().optional(),
  capacity: z.number().int().min(1).max(10000).optional(),
  isActive: z.boolean().optional(),
});

export const updateTrainingSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(1).max(5000).optional(),
  level: LEVEL.optional(),
  coverImage: z.string().trim().max(500).nullable().optional(),
  startDate: z.coerce.date().nullable().optional(),
  capacity: z.number().int().min(1).max(10000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const idParamSchema = z.object({ id: OBJECT_ID });

export type ListTrainingsQuery = z.infer<typeof listTrainingsQuerySchema>;
export type CreateTrainingInput = z.infer<typeof createTrainingSchema>;
export type UpdateTrainingInput = z.infer<typeof updateTrainingSchema>;
