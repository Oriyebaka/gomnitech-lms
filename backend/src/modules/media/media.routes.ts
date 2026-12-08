import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/requireRole";
import { MAX_IMAGE_BYTES } from "./media.service";
import * as controller from "./media.controller";

const STAFF = ["SUPER_ADMIN", "INSTRUCTOR"] as const;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES } });

export const mediaRouter = Router();

// Reading is public: cover images are shown on the public site and in emails,
// to visitors who have no account.
mediaRouter.get("/:id", asyncHandler(controller.getHandler));

// Writing is staff-only. An open upload endpoint is free file hosting for
// anyone who finds it.
mediaRouter.post(
  "/",
  authenticate,
  requireRole(...STAFF),
  upload.single("file"),
  asyncHandler(controller.uploadHandler)
);
