import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { validateQuery } from "../../middleware/validate";
import { listTrainingsQuerySchema } from "./trainings.schema";
import * as trainingsController from "./trainings.controller";

export const trainingsRouter = Router();

// Public — no auth. Admin trainings CRUD lands in a later phase.
trainingsRouter.get(
  "/",
  validateQuery(listTrainingsQuerySchema),
  asyncHandler(trainingsController.listTrainingsHandler)
);
trainingsRouter.get("/:slug", asyncHandler(trainingsController.getTrainingHandler));
