import type { Level, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { parseQuestionsCsv } from "./csv-import";
import type {
  CreateAssessmentInput,
  ListAssessmentsQuery,
  QuestionBodyInput,
  UpdateAssessmentInput,
  UpdateQuestionInput,
} from "./assessments.schema";

const ASSESSMENT_INCLUDE = {
  training: { select: { id: true, title: true, slug: true, level: true } },
  _count: { select: { questions: { where: { archivedAt: null } } } },
} satisfies Prisma.AssessmentInclude;

/**
 * Matches an application to the assessment it should take: a training-specific
 * assessment first, falling back to a level-wide one (trainingId: null).
 * Shared by the applications module (to send "assessment ready") and the
 * attempts module (to start one). See CLAUDE.md section 7 for the rule.
 */
export async function findMatchingAssessment(trainingId: string, level: Level) {
  const specific = await prisma.assessment.findFirst({
    where: { trainingId, isActive: true, archivedAt: null },
  });
  if (specific) return specific;

  return prisma.assessment.findFirst({
    where: { trainingId: null, level, isActive: true, archivedAt: null },
  });
}

export async function listAssessments(query: ListAssessmentsQuery) {
  const where: Prisma.AssessmentWhereInput = {
    archivedAt: null,
    ...(query.trainingId ? { trainingId: query.trainingId } : {}),
    ...(query.level ? { level: query.level } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
  };
  return prisma.assessment.findMany({ where, include: ASSESSMENT_INCLUDE, orderBy: { createdAt: "desc" } });
}

export async function getAssessment(id: string) {
  const assessment = await prisma.assessment.findFirst({
    where: { id, archivedAt: null },
    include: {
      training: { select: { id: true, title: true, slug: true, level: true } },
      questions: { where: { archivedAt: null }, orderBy: { order: "asc" } },
    },
  });
  if (!assessment) throw new AppError(404, "NOT_FOUND", "Assessment not found");
  return assessment;
}

async function assertTrainingExists(trainingId: string) {
  const training = await prisma.training.findFirst({ where: { id: trainingId, archivedAt: null } });
  if (!training) throw new AppError(404, "NOT_FOUND", "Training not found");
}

export async function createAssessment(input: CreateAssessmentInput) {
  if (input.trainingId) await assertTrainingExists(input.trainingId);

  return prisma.assessment.create({
    data: {
      title: input.title,
      trainingId: input.trainingId ?? null,
      level: input.level ?? null,
      passMark: input.passMark,
      durationMinutes: input.durationMinutes,
      isActive: input.isActive ?? true,
      showExplanations: input.showExplanations ?? false,
      archivedAt: null,
    },
    include: ASSESSMENT_INCLUDE,
  });
}

export async function updateAssessment(id: string, input: UpdateAssessmentInput) {
  const existing = await prisma.assessment.findFirst({ where: { id, archivedAt: null } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Assessment not found");
  if (input.trainingId) await assertTrainingExists(input.trainingId);

  return prisma.assessment.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.trainingId !== undefined ? { trainingId: input.trainingId } : {}),
      ...(input.level !== undefined ? { level: input.level } : {}),
      ...(input.passMark !== undefined ? { passMark: input.passMark } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.showExplanations !== undefined ? { showExplanations: input.showExplanations } : {}),
    },
    include: ASSESSMENT_INCLUDE,
  });
}

export async function archiveAssessment(id: string) {
  const existing = await prisma.assessment.findFirst({ where: { id, archivedAt: null } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Assessment not found");
  await prisma.assessment.update({ where: { id }, data: { archivedAt: new Date(), isActive: false } });
}

export async function addQuestion(assessmentId: string, input: QuestionBodyInput) {
  const assessment = await prisma.assessment.findFirst({ where: { id: assessmentId, archivedAt: null } });
  if (!assessment) throw new AppError(404, "NOT_FOUND", "Assessment not found");

  const count = await prisma.question.count({ where: { assessmentId, archivedAt: null } });

  return prisma.question.create({
    data: {
      assessmentId,
      text: input.text,
      options: input.options,
      correctIndex: input.correctIndex,
      order: count + 1,
      explanation: input.explanation ?? null,
      archivedAt: null,
    },
  });
}

export async function updateQuestion(assessmentId: string, questionId: string, input: UpdateQuestionInput) {
  const question = await prisma.question.findFirst({ where: { id: questionId, assessmentId, archivedAt: null } });
  if (!question) throw new AppError(404, "NOT_FOUND", "Question not found");

  const nextOptions = input.options ?? question.options;
  const nextCorrectIndex = input.correctIndex ?? question.correctIndex;
  if (nextCorrectIndex >= nextOptions.length) {
    throw new AppError(400, "VALIDATION_ERROR", "correctIndex must reference one of the options");
  }

  return prisma.question.update({
    where: { id: questionId },
    data: {
      ...(input.text !== undefined ? { text: input.text } : {}),
      ...(input.options !== undefined ? { options: input.options } : {}),
      ...(input.correctIndex !== undefined ? { correctIndex: input.correctIndex } : {}),
      ...(input.explanation !== undefined ? { explanation: input.explanation } : {}),
    },
  });
}

export async function archiveQuestion(assessmentId: string, questionId: string) {
  const question = await prisma.question.findFirst({ where: { id: questionId, assessmentId, archivedAt: null } });
  if (!question) throw new AppError(404, "NOT_FOUND", "Question not found");
  await prisma.question.update({ where: { id: questionId }, data: { archivedAt: new Date() } });
}

export async function reorderQuestions(assessmentId: string, questionIds: string[]) {
  const existing = await prisma.question.findMany({ where: { assessmentId, archivedAt: null }, select: { id: true } });
  const existingIds = new Set(existing.map((q) => q.id));
  if (questionIds.length !== existingIds.size || !questionIds.every((id) => existingIds.has(id))) {
    throw new AppError(400, "VALIDATION_ERROR", "questionIds must list exactly this assessment's active questions");
  }

  await prisma.$transaction(
    questionIds.map((id, index) => prisma.question.update({ where: { id }, data: { order: index + 1 } }))
  );
}

export async function importQuestions(assessmentId: string, buffer: Buffer) {
  const assessment = await prisma.assessment.findFirst({ where: { id: assessmentId, archivedAt: null } });
  if (!assessment) throw new AppError(404, "NOT_FOUND", "Assessment not found");

  const { rows, errors } = await parseQuestionsCsv(buffer);

  if (rows.length > 0) {
    const existingCount = await prisma.question.count({ where: { assessmentId, archivedAt: null } });
    await prisma.question.createMany({
      data: rows.map((row, i) => ({
        assessmentId,
        text: row.text,
        options: row.options,
        correctIndex: row.correctIndex,
        order: existingCount + i + 1,
        explanation: row.explanation ?? null,
        archivedAt: null,
      })),
    });
  }

  return { importedCount: rows.length, errors };
}
