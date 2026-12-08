import type { Request, Response } from "express";
import { AppError } from "../../lib/errors";
import * as service from "./media.service";

export async function uploadHandler(req: Request, res: Response) {
  if (!req.file) throw new AppError(400, "NO_FILE", "Choose an image to upload");
  const result = await service.storeImage(req.file, req.user?.id ?? null);
  res.status(201).json(result);
}

export async function getHandler(req: Request, res: Response) {
  const { buffer, mimeType } = await service.getImage(req.params.id);
  res.setHeader("Content-Type", mimeType);
  res.setHeader("Content-Length", buffer.length);
  // Content is immutable — a new upload gets a new id — so this can be cached
  // hard. Without it every page view re-reads the bytes out of MongoDB.
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.end(buffer);
}
