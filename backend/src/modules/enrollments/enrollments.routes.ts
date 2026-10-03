import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import * as controller from "./enrollments.controller";

export const enrollmentsRouter = Router();

enrollmentsRouter.use(authenticate);
enrollmentsRouter.get("/mine", requireRole("STUDENT"), asyncHandler(controller.mineHandler));
