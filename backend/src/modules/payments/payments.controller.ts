import type { Request, Response } from "express";
import * as service from "./payments.service";

export async function initializeHandler(req: Request, res: Response) {
  const result = await service.startRegistrationPayment(req.body);
  res.status(201).json(result);
}

export function feeHandler(_req: Request, res: Response) {
  res.json(service.registrationFee());
}
