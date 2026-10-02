import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { scopeToOwner } from "../../middleware/scope";
import { validateBody, validateQuery } from "../../middleware/validate";
import { createApplicationSchema, decisionSchema, listApplicationsQuerySchema } from "./applications.schema";
import * as controller from "./applications.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

export const applicationsRouter = Router();

applicationsRouter.use(authenticate);

applicationsRouter.post(
  "/",
  requireRole("STUDENT"),
  validateBody(createApplicationSchema),
  asyncHandler(controller.createHandler)
);
applicationsRouter.get("/mine", requireRole("STUDENT"), asyncHandler(controller.mineHandler));

applicationsRouter.get("/stats", requireRole(...STAFF), asyncHandler(controller.statsHandler));
applicationsRouter.get(
  "/",
  requireRole(...STAFF),
  validateQuery(listApplicationsQuerySchema),
  asyncHandler(controller.listHandler)
);

applicationsRouter.get("/:id", scopeToOwner("userId"), asyncHandler(controller.getHandler));
applicationsRouter.patch(
  "/:id/decision",
  requireRole(...STAFF),
  validateBody(decisionSchema),
  asyncHandler(controller.decisionHandler)
);
