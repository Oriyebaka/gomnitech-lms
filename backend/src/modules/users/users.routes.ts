import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { validateBody, validateQuery } from "../../middleware/validate";
import { listUsersQuerySchema, updateUserSchema } from "./users.schema";
import * as controller from "./users.controller";

export const usersRouter = Router();

// Users management is SUPER_ADMIN only (CLAUDE.md section 8).
usersRouter.use(authenticate, requireRole("SUPER_ADMIN"));

usersRouter.get("/", validateQuery(listUsersQuerySchema), asyncHandler(controller.listHandler));
usersRouter.patch("/:id", validateBody(updateUserSchema), asyncHandler(controller.updateHandler));
