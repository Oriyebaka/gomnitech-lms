import { z } from "zod";

const ROLE = z.enum(["SUPER_ADMIN", "INSTRUCTOR", "STUDENT"]);
const OBJECT_ID = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const listUsersQuerySchema = z.object({
  role: ROLE.optional(),
  isActive: z.coerce.boolean().optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateUserSchema = z
  .object({
    role: ROLE.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isActive !== undefined, {
    message: "Provide a role or isActive to update",
  });

export const idParamSchema = z.object({ id: OBJECT_ID });

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
