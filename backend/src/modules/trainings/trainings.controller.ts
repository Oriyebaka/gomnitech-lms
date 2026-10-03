import type { Request, Response } from "express";
import * as trainingsService from "./trainings.service";
import { idParamSchema, type ListTrainingsQuery } from "./trainings.schema";

export async function listTrainingsHandler(req: Request, res: Response) {
  const { level } = req.query as unknown as ListTrainingsQuery;
  const trainings = await trainingsService.listTrainings(level);
  res.json({ trainings });
}

export async function getTrainingHandler(req: Request, res: Response) {
  const training = await trainingsService.getTrainingBySlug(req.params.slug);
  res.json({ training });
}

export async function listAdminTrainingsHandler(_req: Request, res: Response) {
  const trainings = await trainingsService.listAdminTrainings();
  res.json({ trainings });
}

export async function createTrainingHandler(req: Request, res: Response) {
  const training = await trainingsService.createTraining(req.body);
  res.status(201).json({ training });
}

export async function updateTrainingHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const training = await trainingsService.updateTraining(id, req.body);
  res.json({ training });
}

export async function archiveTrainingHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  await trainingsService.archiveTraining(id);
  res.status(204).send();
}
