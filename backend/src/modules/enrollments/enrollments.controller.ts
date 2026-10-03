import type { Request, Response } from "express";
import * as service from "./enrollments.service";

export async function mineHandler(req: Request, res: Response) {
  const enrollments = await service.listMyEnrollments(req.user!.id);
  res.json({ enrollments });
}
