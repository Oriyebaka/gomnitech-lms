import { prisma } from "../../lib/prisma";

const INCLUDE = {
  training: { select: { id: true, title: true, slug: true, level: true, coverImage: true, startDate: true } },
} as const;

export function listMyEnrollments(userId: string) {
  return prisma.enrollment.findMany({
    where: { userId, archivedAt: null },
    include: INCLUDE,
    orderBy: { enrolledAt: "desc" },
  });
}
