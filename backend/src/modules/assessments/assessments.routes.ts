import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { validateBody, validateQuery } from "../../middleware/validate";
import {
  createAssessmentSchema,
  listAssessmentsQuerySchema,
  questionBodySchema,
  updateAssessmentSchema,
  updateQuestionSchema,
} from "./assessments.schema";
import * as controller from "./assessments.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

// CSV only — a bulk-import of a few hundred questions is at most tens of KB.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

export const assessmentsRouter = Router();

assessmentsRouter.use(authenticate, requireRole(...STAFF));

assessmentsRouter.get("/", validateQuery(listAssessmentsQuerySchema), asyncHandler(controller.listHandler));
assessmentsRouter.post("/", validateBody(createAssessmentSchema), asyncHandler(controller.createHandler));
assessmentsRouter.get("/:id", asyncHandler(controller.getHandler));
assessmentsRouter.patch("/:id", validateBody(updateAssessmentSchema), asyncHandler(controller.updateHandler));
assessmentsRouter.delete("/:id", asyncHandler(controller.archiveHandler));

assessmentsRouter.post("/:id/questions", validateBody(questionBodySchema), asyncHandler(controller.addQuestionHandler));
assessmentsRouter.patch(
  "/:id/questions/reorder",
  asyncHandler(controller.reorderQuestionsHandler)
);
assessmentsRouter.patch(
  "/:id/questions/:questionId",
  validateBody(updateQuestionSchema),
  asyncHandler(controller.updateQuestionHandler)
);
assessmentsRouter.delete("/:id/questions/:questionId", asyncHandler(controller.archiveQuestionHandler));

assessmentsRouter.post("/:id/questions/import", upload.single("file"), asyncHandler(controller.importQuestionsHandler));
