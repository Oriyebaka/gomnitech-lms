import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { validateQuery } from "../../middleware/validate";
import { listAuditLogQuerySchema } from "./audit-log.schema";
import * as controller from "./audit-log.controller";

export const auditLogRouter = Router();

// SUPER_ADMIN only (CLAUDE.md section 8).
auditLogRouter.use(authenticate, requireRole("SUPER_ADMIN"));

auditLogRouter.get("/", validateQuery(listAuditLogQuerySchema), asyncHandler(controller.listHandler));
auditLogRouter.get("/facets", asyncHandler(controller.facetsHandler));
