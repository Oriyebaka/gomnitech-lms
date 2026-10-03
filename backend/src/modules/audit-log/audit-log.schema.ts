import { z } from "zod";

const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const listAuditLogQuerySchema = z.object({
  model: z.string().trim().max(100).optional(),
  action: z.string().trim().max(100).optional(),
  actorId: OBJECT_ID.optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListAuditLogQuery = z.infer<typeof listAuditLogQuerySchema>;
