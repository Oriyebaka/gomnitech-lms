import type { Request, Response } from "express";
import * as trainingsService from "./trainings.service";
import type { ListTrainingsQuery } from "./trainings.schema";

export async function listTrainingsHandler(req: Request, res: Response) {
  const { level } = req.query as unknown as ListTrainingsQuery;
  const trainings = await trainingsService.listTrainings(level);
  res.json({ trainings });
}

export async function getTrainingHandler(req: Request, res: Response) {
  const training = await trainingsService.getTrainingBySlug(req.params.slug);
  res.json({ training });
}
