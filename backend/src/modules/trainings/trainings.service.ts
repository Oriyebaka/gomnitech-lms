import type { Level } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";

export async function listTrainings(level?: Level) {
  return prisma.training.findMany({
    where: {
      isActive: true,
      archivedAt: null,
      ...(level ? { level } : {}),
    },
    orderBy: { startDate: "asc" },
  });
}

export async function getTrainingBySlug(slug: string) {
  const training = await prisma.training.findFirst({
    where: { slug, isActive: true, archivedAt: null },
  });

  if (!training) {
    throw new AppError(404, "NOT_FOUND", "Training not found");
  }

  return training;
}
