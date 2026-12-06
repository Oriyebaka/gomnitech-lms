import type { Request, Response } from "express";
import * as service from "./registrations.service";

export async function submitHandler(req: Request, res: Response) {
  const result = await service.submitRegistration(req.body);
  res.status(201).json(result);
}

export async function redeemHandler(req: Request, res: Response) {
  const result = await service.redeemInvite(req.body);
  res.json(result);
}
