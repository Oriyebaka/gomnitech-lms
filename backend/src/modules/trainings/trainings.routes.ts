import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { validateBody, validateQuery } from "../../middleware/validate";
import { createTrainingSchema, listTrainingsQuerySchema, updateTrainingSchema } from "./trainings.schema";
import * as trainingsController from "./trainings.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

export const trainingsRouter = Router();

// Public — no auth.
trainingsRouter.get(
  "/",
  validateQuery(listTrainingsQuerySchema),
  asyncHandler(trainingsController.listTrainingsHandler)
);

// Admin CRUD. "/admin" must stay ahead of the public "/:slug" catch-all below,
// or Express would match it as a slug lookup instead.
trainingsRouter.get(
  "/admin",
  authenticate,
  requireRole(...STAFF),
  asyncHandler(trainingsController.listAdminTrainingsHandler)
);
trainingsRouter.post(
  "/",
  authenticate,
  requireRole(...STAFF),
  validateBody(createTrainingSchema),
  asyncHandler(trainingsController.createTrainingHandler)
);
trainingsRouter.patch(
  "/:id",
  authenticate,
  requireRole(...STAFF),
  validateBody(updateTrainingSchema),
  asyncHandler(trainingsController.updateTrainingHandler)
);
trainingsRouter.delete(
  "/:id",
  authenticate,
  requireRole(...STAFF),
  asyncHandler(trainingsController.archiveTrainingHandler)
);

trainingsRouter.get("/:slug", asyncHandler(trainingsController.getTrainingHandler));
