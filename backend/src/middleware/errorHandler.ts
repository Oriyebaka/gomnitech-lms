import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { MulterError } from "multer";
import { AppError } from "../lib/errors";

const MULTER_MESSAGE: Partial<Record<MulterError["code"], string>> = {
  LIMIT_FILE_SIZE: "That file is too large.",
  LIMIT_UNEXPECTED_FILE: "Unexpected file field.",
};

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Invalid request", details: err.flatten() },
    });
    return;
  }

  if (err instanceof MulterError) {
    res.status(400).json({
      error: { code: err.code, message: MULTER_MESSAGE[err.code] ?? "Upload failed." },
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
}
