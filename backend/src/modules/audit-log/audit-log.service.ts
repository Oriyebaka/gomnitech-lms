import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import type { ListAuditLogQuery } from "./audit-log.schema";

const INCLUDE = {
  actor: { select: { id: true, name: true, email: true } },
} satisfies Prisma.AuditLogInclude;

export async function listAuditLog(query: ListAuditLogQuery) {
  const createdAt: Prisma.DateTimeFilter = {};
  if (query.from) createdAt.gte = new Date(`${query.from}T00:00:00.000Z`);
  if (query.to) {
    const end = new Date(`${query.to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    createdAt.lt = end;
  }

  const where: Prisma.AuditLogWhereInput = {
    archivedAt: null,
    ...(query.model ? { model: query.model } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(query.actorId ? { actorId: query.actorId } : {}),
    ...(query.from || query.to ? { createdAt } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

/** Distinct values to populate the admin UI's model/action filter dropdowns. */
export async function listAuditLogFacets() {
  const [models, actions] = await Promise.all([
    prisma.auditLog.findMany({ where: { archivedAt: null }, distinct: ["model"], select: { model: true } }),
    prisma.auditLog.findMany({ where: { archivedAt: null }, distinct: ["action"], select: { action: true } }),
  ]);
  return {
    models: models.map((m) => m.model).sort(),
    actions: actions.map((a) => a.action).sort(),
  };
}
