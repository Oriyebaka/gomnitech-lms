import type { Request, Response } from "express";
import { AppError } from "../../lib/errors";
import * as service from "./assessments.service";
import {
  idParamSchema,
  nestedIdParamSchema,
  reorderQuestionsSchema,
  type ListAssessmentsQuery,
} from "./assessments.schema";

export async function listHandler(req: Request, res: Response) {
  const assessments = await service.listAssessments(req.query as unknown as ListAssessmentsQuery);
  res.json({ assessments });
}

export async function getHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const assessment = await service.getAssessment(id);
  res.json({ assessment });
}

export async function createHandler(req: Request, res: Response) {
  const assessment = await service.createAssessment(req.body);
  res.status(201).json({ assessment });
}

export async function updateHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const assessment = await service.updateAssessment(id, req.body);
  res.json({ assessment });
}

export async function archiveHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await service.archiveAssessment(id);
  res.status(204).send();
}

export async function addQuestionHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const question = await service.addQuestion(id, req.body);
  res.status(201).json({ question });
}

export async function updateQuestionHandler(req: Request, res: Response) {
  const { id, questionId } = nestedIdParamSchema.parse(req.params);
  const question = await service.updateQuestion(id, questionId, req.body);
  res.json({ question });
}

export async function archiveQuestionHandler(req: Request, res: Response) {
  const { id, questionId } = nestedIdParamSchema.parse(req.params);
  await service.archiveQuestion(id, questionId);
  res.status(204).send();
}

export async function reorderQuestionsHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const { questionIds } = reorderQuestionsSchema.parse(req.body);
  await service.reorderQuestions(id, questionIds);
  res.status(204).send();
}

export async function importQuestionsHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  if (!req.file) throw new AppError(400, "NO_FILE", "Attach a CSV file in the 'file' field");
  const result = await service.importQuestions(id, req.file.buffer);
  res.json(result);
}
