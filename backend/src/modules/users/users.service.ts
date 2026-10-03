import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import type { ListUsersQuery, UpdateUserInput } from "./users.schema";

const SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function listUsers(query: ListUsersQuery) {
  const where: Prisma.UserWhereInput = {
    archivedAt: null,
    ...(query.role ? { role: query.role } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { email: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: SELECT,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

export async function updateUser(id: string, actorId: string, input: UpdateUserInput) {
  if (id === actorId && (input.isActive === false || input.role !== undefined)) {
    throw new AppError(400, "CANNOT_MODIFY_SELF", "You can't change your own role or deactivate your own account");
  }

  const existing = await prisma.user.findFirst({ where: { id, archivedAt: null } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "User not found");

  return prisma.user.update({
    where: { id },
    data: { role: input.role, isActive: input.isActive },
    select: SELECT,
  });
}
