import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { scopeToOwner } from "../../middleware/scope";
import { validateBody, validateQuery } from "../../middleware/validate";
import { createApplicationSchema, decisionSchema, listApplicationsQuerySchema } from "./applications.schema";
import * as controller from "./applications.controller";
import { attemptRouter } from "../attempts/attempts.routes";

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
applicationsRouter.get("/keywords", requireRole(...STAFF), asyncHandler(controller.keywordsHandler));
// "/export" must stay ahead of "/:id" below, or Express would try to parse it as an id.
applicationsRouter.get(
  "/export",
  requireRole(...STAFF),
  validateQuery(listApplicationsQuerySchema),
  asyncHandler(controller.exportHandler)
);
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

applicationsRouter.use("/:id/attempt", attemptRouter);
