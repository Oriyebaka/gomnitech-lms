import type { ApplicationStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { sendApplicationReceivedEmail, sendAssessmentReadyEmail, sendDecisionEmail } from "./applications.emails";
import type { CreateApplicationInput, DecisionInput, ListApplicationsQuery } from "./applications.schema";
import { findMatchingAssessment } from "../assessments/assessments.service";

const INCLUDE = {
  training: { select: { id: true, title: true, slug: true, level: true, coverImage: true, startDate: true } },
  user: { select: { id: true, name: true, email: true, phone: true } },
  reviewedBy: { select: { id: true, name: true } },
  // One attempt per application in practice (phase 5) — surfaced here so the
  // student portal and admin table can show assessment status inline without
  // a second round-trip per application.
  attempts: {
    where: { archivedAt: null },
    select: { id: true, status: true, score: true, percentage: true, passed: true, startedAt: true, submittedAt: true },
  },
} satisfies Prisma.ApplicationInclude;

/** Once an application reaches one of these, its decision can't be changed. */
const FINAL_STATUSES: ApplicationStatus[] = ["ACCEPTED", "REJECTED"];

async function notify(task: Promise<void>) {
  try {
    await task;
  } catch (err) {
    // A failed email must never undo the application change itself.
    console.error("[applications] email failed", err);
  }
}

export async function createApplication(userId: string, input: CreateApplicationInput) {
  const training = await prisma.training.findFirst({
    where: { id: input.trainingId, isActive: true, archivedAt: null },
  });
  if (!training) throw new AppError(404, "NOT_FOUND", "This training is not open for applications");

  const existing = await prisma.application.findFirst({
    where: { userId, trainingId: training.id, archivedAt: null, status: { not: "REJECTED" } },
  });
  if (existing) {
    throw new AppError(409, "ALREADY_APPLIED", "You already have an application for this training");
  }

  const application = await prisma.application.create({
    data: {
      userId,
      trainingId: training.id,
      levelSelected: input.levelSelected,
      motivation: input.motivation,
      status: "PENDING",
      reviewedById: null,
      reviewNote: null,
      archivedAt: null,
    },
    include: INCLUDE,
  });

  await notify(sendApplicationReceivedEmail(application.user, training.title));

  const assessment = await findMatchingAssessment(training.id, input.levelSelected);
  if (assessment) {
    await notify(sendAssessmentReadyEmail(application.user, training.title, assessment.durationMinutes));
  }

  return application;
}

export function listMyApplications(userId: string) {
  return prisma.application.findMany({
    where: { userId, archivedAt: null },
    include: INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

function buildApplicationsWhere(query: ListApplicationsQuery): Prisma.ApplicationWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  if (query.from) createdAt.gte = new Date(`${query.from}T00:00:00.000Z`);
  if (query.to) {
    const end = new Date(`${query.to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    createdAt.lt = end;
  }

  return {
    archivedAt: null,
    ...(query.trainingId ? { trainingId: query.trainingId } : {}),
    ...(query.level ? { levelSelected: query.level } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to ? { createdAt } : {}),
    ...(query.q
      ? {
          user: {
            is: {
              OR: [
                { name: { contains: query.q, mode: "insensitive" } },
                { email: { contains: query.q, mode: "insensitive" } },
              ],
            },
          },
        }
      : {}),
  };
}

export async function listApplications(query: ListApplicationsQuery) {
  const where = buildApplicationsWhere(query);

  const [items, total] = await Promise.all([
    prisma.application.findMany({
      where,
      include: INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.application.count({ where }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

/** Same filters as listApplications, unpaginated — backs the admin Excel export. */
export function listAllApplicationsForExport(query: ListApplicationsQuery) {
  return prisma.application.findMany({
    where: buildApplicationsWhere(query),
    include: INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

export async function applicationStats() {
  const groups = await prisma.application.groupBy({
    by: ["status"],
    where: { archivedAt: null },
    _count: { _all: true },
  });
  const byStatus = Object.fromEntries(groups.map((g) => [g.status, g._count._all])) as Partial<
    Record<ApplicationStatus, number>
  >;
  const total = groups.reduce((sum, g) => sum + g._count._all, 0);
  return { total, byStatus };
}

// Function words plus the terms every applicant uses by definition — they'd
// otherwise dominate the cloud and say nothing about what applicants actually want.
const KEYWORD_STOPWORDS = new Set([
  "a","about","after","all","also","am","an","and","any","are","as","at","be","because","been","before","being",
  "but","by","can","could","did","do","does","doing","for","from","get","getting","had","has","have","having",
  "he","her","here","him","his","how","i","if","in","into","is","it","its","just","like","make","me","more",
  "most","my","need","no","not","now","of","on","one","only","or","other","our","out","over","own","really",
  "same","she","should","so","some","such","than","that","the","their","them","then","there","these","they",
  "this","those","through","to","too","up","use","using","very","want","wanted","was","way","we","well","were",
  "what","when","where","which","while","who","why","will","with","would","you","your",
  "training","course","learn","learning","program","gomnitech",
]);

/** Most-used words across application motivations — backs the admin word cloud. */
export async function applicationKeywords(limit = 40) {
  const rows = await prisma.application.findMany({
    where: { archivedAt: null, motivation: { not: null } },
    select: { motivation: true },
  });

  const counts = new Map<string, number>();
  for (const row of rows) {
    // Count each word once per application, so one long rambling motivation
    // can't single-handedly inflate a term across the whole cloud.
    const seen = new Set(
      (row.motivation ?? "")
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter((w) => w.length > 3 && !KEYWORD_STOPWORDS.has(w))
    );
    for (const word of seen) counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  return {
    keywords: [...counts.entries()]
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
      .slice(0, limit),
  };
}

/** `scope` is the forced where from scopeToOwner — students only ever reach their own rows. */
export async function getApplication(id: string, scope: Record<string, unknown>) {
  const application = await prisma.application.findFirst({
    where: { id, archivedAt: null, ...scope },
    include: INCLUDE,
  });
  if (!application) throw new AppError(404, "NOT_FOUND", "Application not found");
  return application;
}

export async function decide(id: string, reviewerId: string, input: DecisionInput) {
  const current = await prisma.application.findFirst({ where: { id, archivedAt: null } });
  if (!current) throw new AppError(404, "NOT_FOUND", "Application not found");
  if (FINAL_STATUSES.includes(current.status)) {
    throw new AppError(409, "ALREADY_DECIDED", `This application was already ${current.status.toLowerCase()}`);
  }

  const application = await prisma.application.update({
    where: { id },
    data: { status: input.status, reviewedById: reviewerId, reviewNote: input.note || null },
    include: INCLUDE,
  });

  if (input.status === "ACCEPTED") {
    const enrolled = await prisma.enrollment.findFirst({
      where: { userId: application.userId, trainingId: application.trainingId, archivedAt: null },
    });
    if (!enrolled) {
      await prisma.enrollment.create({
        data: {
          userId: application.userId,
          trainingId: application.trainingId,
          status: "ACTIVE",
          enrolledAt: new Date(),
          archivedAt: null,
        },
      });
    }
  }

  await notify(sendDecisionEmail(application.user, application.training.title, input.status, application.reviewNote));
  return application;
}
