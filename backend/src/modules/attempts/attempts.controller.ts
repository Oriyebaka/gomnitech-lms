import type { Request, Response } from "express";
import { sendExcel } from "../../lib/excel-export";
import * as service from "./attempts.service";
import { applicationIdParamSchema, type ListAttemptsQuery } from "./attempts.schema";

export async function startHandler(req: Request, res: Response) {
  const { id } = applicationIdParamSchema.parse(req.params);
  const attempt = await service.startAttempt(id, req.user!.id);
  res.status(201).json({ attempt });
}

export async function getHandler(req: Request, res: Response) {
  const { id } = applicationIdParamSchema.parse(req.params);
  const attempt = await service.getAttempt(id, req.user!);
  res.json({ attempt });
}

export async function saveAnswerHandler(req: Request, res: Response) {
  const { id } = applicationIdParamSchema.parse(req.params);
  const attempt = await service.saveAnswer(id, req.user!.id, req.body);
  res.json({ attempt });
}

export async function submitHandler(req: Request, res: Response) {
  const { id } = applicationIdParamSchema.parse(req.params);
  const attempt = await service.submitAttempt(id, req.user!.id);
  res.json({ attempt });
}

export async function resetHandler(req: Request, res: Response) {
  const { id } = applicationIdParamSchema.parse(req.params);
  await service.resetAttempt(id);
  res.status(204).send();
}

export async function listHandler(req: Request, res: Response) {
  const result = await service.listAttempts(req.query as unknown as ListAttemptsQuery);
  res.json(result);
}

export async function statsHandler(req: Request, res: Response) {
  const assessmentId = typeof req.query.assessmentId === "string" ? req.query.assessmentId : undefined;
  res.json(await service.attemptStats(assessmentId));
}

export async function exportHandler(req: Request, res: Response) {
  const attempts = await service.listAllAttemptsForExport(req.query as unknown as ListAttemptsQuery);
  await sendExcel(
    res,
    "results.xlsx",
    "Results",
    [
      { header: "Student", value: (a) => a.user.name, width: 28 },
      { header: "Email", value: (a) => a.user.email, width: 32 },
      { header: "Training", value: (a) => a.application.training.title, width: 32 },
      { header: "Assessment", value: (a) => a.assessment.title, width: 32 },
      { header: "Score", value: (a) => a.score ?? "" },
      { header: "Percentage", value: (a) => a.percentage ?? "" },
      { header: "Passed", value: (a) => (a.passed ? "Yes" : "No") },
      { header: "Status", value: (a) => a.status },
      { header: "Submitted", value: (a) => a.submittedAt ?? "" },
    ],
    attempts
  );
}
