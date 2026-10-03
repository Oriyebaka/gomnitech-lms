import type { Level } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import type { CreateTrainingInput, UpdateTrainingInput } from "./trainings.schema";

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

/** All non-archived trainings, including inactive ones — admins need to see and reactivate those too. */
export function listAdminTrainings() {
  return prisma.training.findMany({
    where: { archivedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || "training";
  let slug = base;
  let suffix = 2;
  while (await prisma.training.findUnique({ where: { slug } })) {
    slug = `${base}-${suffix}`;
    suffix++;
  }
  return slug;
}

export async function createTraining(input: CreateTrainingInput) {
  const slug = await uniqueSlug(input.title);
  return prisma.training.create({
    data: {
      title: input.title,
      slug,
      description: input.description,
      level: input.level,
      coverImage: input.coverImage ?? null,
      startDate: input.startDate ?? null,
      capacity: input.capacity ?? null,
      isActive: input.isActive ?? true,
      archivedAt: null,
    },
  });
}

export async function updateTraining(id: string, input: UpdateTrainingInput) {
  const existing = await prisma.training.findFirst({ where: { id, archivedAt: null } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Training not found");

  return prisma.training.update({
    where: { id },
    data: {
      title: input.title,
      description: input.description,
      level: input.level,
      coverImage: input.coverImage,
      startDate: input.startDate,
      capacity: input.capacity,
      isActive: input.isActive,
    },
  });
}

export async function archiveTraining(id: string) {
  const existing = await prisma.training.findFirst({ where: { id, archivedAt: null } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Training not found");
  await prisma.training.update({ where: { id }, data: { archivedAt: new Date(), isActive: false } });
}
