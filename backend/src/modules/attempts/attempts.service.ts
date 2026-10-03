import crypto from "node:crypto";
import type { Assessment, Attempt, Prisma, Question, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { findMatchingAssessment } from "../assessments/assessments.service";
import type { ListAttemptsQuery, SaveAnswerInput } from "./attempts.schema";

interface Shuffle {
  /** Presentation order of question ids for this attempt. */
  questionIds: string[];
  /** Per question: shuffled option position -> original option index. */
  options: Record<string, number[]>;
}

type AttemptWithAssessment = Attempt & { assessment: Assessment };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildShuffle(questions: Question[]): Shuffle {
  const ordered = shuffle(questions);
  const options: Record<string, number[]> = {};
  for (const q of ordered) {
    options[q.id] = shuffle(q.options.map((_, i) => i));
  }
  return { questionIds: ordered.map((q) => q.id), options };
}

function getShuffle(attempt: Attempt): Shuffle {
  return attempt.questionOrder as unknown as Shuffle;
}

function getAnswers(attempt: Attempt): Record<string, number> {
  return (attempt.answers as Record<string, number>) ?? {};
}

function deadlineOf(attempt: AttemptWithAssessment): Date {
  return new Date(attempt.startedAt.getTime() + attempt.assessment.durationMinutes * 60_000);
}

/** Grades against the live Question.correctIndex — there's no answer-key versioning in v1. */
async function finalize(attempt: AttemptWithAssessment, status: "SUBMITTED" | "EXPIRED", at: Date) {
  const shuffleMap = getShuffle(attempt);
  const answers = getAnswers(attempt);
  const questions = await prisma.question.findMany({ where: { id: { in: shuffleMap.questionIds } } });
  const byId = new Map(questions.map((q) => [q.id, q]));

  let correct = 0;
  for (const questionId of shuffleMap.questionIds) {
    const question = byId.get(questionId);
    const selectedShuffledIndex = answers[questionId];
    if (!question || selectedShuffledIndex === undefined) continue;
    const originalIndex = shuffleMap.options[questionId]?.[selectedShuffledIndex];
    if (originalIndex === question.correctIndex) correct++;
  }

  const total = shuffleMap.questionIds.length;
  const percentage = total > 0 ? (correct / total) * 100 : 0;
  const passed = percentage >= attempt.assessment.passMark;

  const updated = await prisma.attempt.update({
    where: { id: attempt.id },
    data: { status, score: correct, percentage, passed, submittedAt: at },
    include: { assessment: true },
  });

  await prisma.application.update({ where: { id: attempt.applicationId }, data: { status: "ASSESSED" } });

  return updated;
}

/** Any read or write on an in-progress attempt passes through here first. */
async function finalizeIfExpired(attempt: AttemptWithAssessment): Promise<AttemptWithAssessment> {
  if (attempt.status !== "IN_PROGRESS") return attempt;
  const deadline = deadlineOf(attempt);
  if (new Date() <= deadline) return attempt;
  return finalize(attempt, "EXPIRED", deadline);
}

async function fetchAttempt(applicationId: string): Promise<AttemptWithAssessment> {
  const attempt = await prisma.attempt.findFirst({
    where: { applicationId, archivedAt: null },
    include: { assessment: true },
  });
  if (!attempt) throw new AppError(404, "NOT_FOUND", "No attempt found for this application");
  return finalizeIfExpired(attempt);
}

function assertOwner(attempt: Attempt, userId: string) {
  if (attempt.userId !== userId) {
    // 404, not 403 — a student shouldn't learn whether an attempt exists for someone else.
    throw new AppError(404, "NOT_FOUND", "No attempt found for this application");
  }
}

interface PublicQuestion {
  id: string;
  text: string;
  options: string[];
}

function buildPublicQuestions(questions: Question[], shuffleMap: Shuffle): PublicQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return shuffleMap.questionIds
    .map((id) => {
      const question = byId.get(id);
      if (!question) return null;
      const order = shuffleMap.options[id] ?? [];
      return { id: question.id, text: question.text, options: order.map((originalIndex) => question.options[originalIndex]) };
    })
    .filter((q): q is PublicQuestion => q !== null);
}

async function buildResponse(attempt: AttemptWithAssessment) {
  const shuffleMap = getShuffle(attempt);
  const questions = await prisma.question.findMany({ where: { id: { in: shuffleMap.questionIds } } });
  const isDone = attempt.status !== "IN_PROGRESS";

  const reveal: Record<string, { correctIndex: number; explanation: string | null }> | undefined =
    isDone && attempt.assessment.showExplanations
      ? Object.fromEntries(
          questions.map((q) => {
            const order = shuffleMap.options[q.id] ?? [];
            // Translate the original correctIndex into this attempt's shuffled position.
            const shuffledCorrectIndex = order.indexOf(q.correctIndex);
            return [q.id, { correctIndex: shuffledCorrectIndex, explanation: q.explanation }];
          })
        )
      : undefined;

  return {
    id: attempt.id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    deadline: deadlineOf(attempt),
    submittedAt: attempt.submittedAt,
    answers: getAnswers(attempt),
    questions: buildPublicQuestions(questions, shuffleMap),
    assessment: {
      id: attempt.assessment.id,
      title: attempt.assessment.title,
      passMark: attempt.assessment.passMark,
      durationMinutes: attempt.assessment.durationMinutes,
    },
    score: isDone ? attempt.score : null,
    percentage: isDone ? attempt.percentage : null,
    passed: isDone ? attempt.passed : null,
    reveal,
  };
}

export async function startAttempt(applicationId: string, userId: string) {
  const application = await prisma.application.findFirst({ where: { id: applicationId, archivedAt: null } });
  if (!application) throw new AppError(404, "NOT_FOUND", "Application not found");
  if (application.userId !== userId) throw new AppError(404, "NOT_FOUND", "Application not found");
  if (application.status !== "PENDING") {
    throw new AppError(409, "INVALID_STATE", "This application isn't awaiting an assessment");
  }

  const existingAttempt = await prisma.attempt.findFirst({ where: { applicationId, archivedAt: null } });
  if (existingAttempt) throw new AppError(409, "ATTEMPT_EXISTS", "You already have an attempt for this application");

  const assessment = await findMatchingAssessment(application.trainingId, application.levelSelected);
  if (!assessment) throw new AppError(404, "NO_ASSESSMENT", "No assessment is available for this training yet");

  const questions = await prisma.question.findMany({
    where: { assessmentId: assessment.id, archivedAt: null },
    orderBy: { order: "asc" },
  });
  if (questions.length === 0) throw new AppError(409, "NO_QUESTIONS", "This assessment has no questions yet");

  const shuffleMap = buildShuffle(questions);

  const attempt = await prisma.attempt.create({
    data: {
      userId,
      applicationId,
      assessmentId: assessment.id,
      questionOrder: shuffleMap as unknown as Prisma.InputJsonValue,
      answers: {},
      score: null,
      percentage: null,
      passed: null,
      startedAt: new Date(),
      submittedAt: null,
      status: "IN_PROGRESS",
      archivedAt: null,
    },
    include: { assessment: true },
  });

  await prisma.application.update({ where: { id: applicationId }, data: { status: "ASSESSMENT_PENDING" } });

  return buildResponse(attempt);
}

export async function getAttempt(applicationId: string, requester: { id: string; role: Role }) {
  const attempt = await fetchAttempt(applicationId);
  if (requester.role === "STUDENT") assertOwner(attempt, requester.id);
  return buildResponse(attempt);
}

export async function saveAnswer(applicationId: string, userId: string, input: SaveAnswerInput) {
  const attempt = await fetchAttempt(applicationId);
  assertOwner(attempt, userId);

  if (attempt.status !== "IN_PROGRESS") {
    throw new AppError(
      409,
      "ATTEMPT_CLOSED",
      attempt.status === "EXPIRED"
        ? "Time's up — this attempt was submitted automatically"
        : "This attempt has already been submitted"
    );
  }

  const shuffleMap = getShuffle(attempt);
  const optionOrder = shuffleMap.options[input.questionId];
  if (!optionOrder) throw new AppError(400, "INVALID_QUESTION", "This question is not part of this attempt");
  if (input.selectedIndex >= optionOrder.length) {
    throw new AppError(400, "INVALID_OPTION", "Option index is out of range");
  }

  // Concurrent answer saves (the student can click two options back-to-back before
  // either PATCH resolves) must not race: a typed update would read the whole `answers`
  // object and write it back, so the slower of two concurrent requests would silently
  // overwrite the faster one's answer with a stale copy. $set on a dotted path is atomic
  // at the MongoDB level and sidesteps that read-modify-write race entirely.
  await prisma.$runCommandRaw({
    update: "Attempt",
    updates: [
      {
        q: { _id: { $oid: attempt.id } },
        u: {
          $set: {
            [`answers.${input.questionId}`]: input.selectedIndex,
            updatedAt: { $date: new Date().toISOString() },
          },
        },
      },
    ],
  });

  const updated = await fetchAttempt(applicationId);
  return buildResponse(updated);
}

export async function submitAttempt(applicationId: string, userId: string) {
  const attempt = await fetchAttempt(applicationId);
  assertOwner(attempt, userId);

  // Already finalized (just now by the expiry check above, or earlier) — idempotent.
  if (attempt.status !== "IN_PROGRESS") return buildResponse(attempt);

  const finalized = await finalize(attempt, "SUBMITTED", new Date());
  return buildResponse(finalized);
}

export async function resetAttempt(applicationId: string) {
  const application = await prisma.application.findFirst({ where: { id: applicationId, archivedAt: null } });
  if (!application) throw new AppError(404, "NOT_FOUND", "Application not found");

  const attempt = await prisma.attempt.findFirst({ where: { applicationId, archivedAt: null } });
  if (!attempt) throw new AppError(404, "NOT_FOUND", "No attempt to reset");

  await prisma.attempt.update({ where: { id: attempt.id }, data: { archivedAt: new Date() } });
  await prisma.application.update({ where: { id: applicationId }, data: { status: "PENDING" } });
}

const RESULT_INCLUDE = {
  user: { select: { id: true, name: true, email: true } },
  assessment: { select: { id: true, title: true, passMark: true, level: true, trainingId: true } },
  application: { select: { id: true, training: { select: { id: true, title: true, slug: true } } } },
} satisfies Prisma.AttemptInclude;

function buildAttemptsWhere(query: ListAttemptsQuery): Prisma.AttemptWhereInput {
  const submittedAt: Prisma.DateTimeFilter = {};
  if (query.from) submittedAt.gte = new Date(`${query.from}T00:00:00.000Z`);
  if (query.to) {
    const end = new Date(`${query.to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    submittedAt.lt = end;
  }

  return {
    archivedAt: null,
    status: { in: ["SUBMITTED", "EXPIRED"] },
    ...(query.assessmentId ? { assessmentId: query.assessmentId } : {}),
    ...(query.passed !== undefined ? { passed: query.passed } : {}),
    ...(query.from || query.to ? { submittedAt } : {}),
    ...(query.trainingId || query.level
      ? {
          assessment: {
            is: {
              ...(query.trainingId ? { trainingId: query.trainingId } : {}),
              ...(query.level ? { level: query.level } : {}),
            },
          },
        }
      : {}),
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

export async function listAttempts(query: ListAttemptsQuery) {
  const where = buildAttemptsWhere(query);

  const [items, total] = await Promise.all([
    prisma.attempt.findMany({
      where,
      include: RESULT_INCLUDE,
      orderBy: { submittedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.attempt.count({ where }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

/** Same filters as listAttempts, unpaginated — backs the admin Excel export. */
export function listAllAttemptsForExport(query: ListAttemptsQuery) {
  return prisma.attempt.findMany({
    where: buildAttemptsWhere(query),
    include: RESULT_INCLUDE,
    orderBy: { submittedAt: "desc" },
  });
}

export async function attemptStats(assessmentId?: string) {
  const where: Prisma.AttemptWhereInput = {
    archivedAt: null,
    status: { in: ["SUBMITTED", "EXPIRED"] },
    ...(assessmentId ? { assessmentId } : {}),
  };
  const attempts = await prisma.attempt.findMany({ where, select: { percentage: true, passed: true } });

  const total = attempts.length;
  const passed = attempts.filter((a) => a.passed).length;
  const averagePercentage = total > 0 ? attempts.reduce((sum, a) => sum + (a.percentage ?? 0), 0) / total : 0;

  const distribution = Array.from({ length: 10 }, (_, i) => ({ range: `${i * 10}-${i * 10 + 9}`, count: 0 }));
  for (const a of attempts) {
    const pct = Math.min(99, Math.max(0, Math.floor(a.percentage ?? 0)));
    distribution[Math.floor(pct / 10)].count++;
  }

  return { total, passed, failed: total - passed, averagePercentage, distribution };
}
