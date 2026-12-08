import type { Request, Response } from "express";
import * as service from "./registrations.service";

export async function submitHandler(req: Request, res: Response) {
  const result = await service.submitRegistration(req.body);
  res.status(201).json(result);
}

export async function listHandler(req: Request, res: Response) {
  const result = await service.listRegistrations(req.query as never);
  res.json(result);
}

export async function selectHandler(req: Request, res: Response) {
  const result = await service.selectRegistration(req.params.id, req.user!.id);
  res.json(result);
}

export async function verifyHandler(req: Request, res: Response) {
  const result = await service.verifyRegistration(req.body);
  res.json(result);
}

export async function statusHandler(req: Request, res: Response) {
  const result = await service.registrationStatus(req.params.reference);
  res.json(result);
}

export async function completeHandler(req: Request, res: Response) {
  const result = await service.completeRegistration(req.body);
  res.status(201).json(result);
}
