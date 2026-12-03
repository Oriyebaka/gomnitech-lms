import { z } from "zod";

const LEVEL = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
const STATUS = z.enum(["PENDING", "ASSESSMENT_PENDING", "ASSESSED", "ACCEPTED", "REJECTED", "WAITLISTED"]);
const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const listApplicationsQuerySchema = z.object({
  trainingId: OBJECT_ID.optional(),
  level: LEVEL.optional(),
  status: STATUS.optional(),
  from: DATE.optional(),
  to: DATE.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const decisionSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "WAITLISTED"]),
  note: z.string().trim().max(1000).optional(),
});

export const idParamSchema = z.object({ id: OBJECT_ID });

export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
export type DecisionInput = z.infer<typeof decisionSchema>;
