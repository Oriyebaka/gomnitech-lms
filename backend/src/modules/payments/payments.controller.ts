import type { Request, Response } from "express";
import * as service from "./payments.service";

export async function initializeHandler(req: Request, res: Response) {
  const result = await service.startRegistrationPayment(req.body);
  res.status(201).json(result);
}

export async function verifyHandler(req: Request, res: Response) {
  const result = await service.checkPayment(req.params.reference);
  res.json(result);
}
