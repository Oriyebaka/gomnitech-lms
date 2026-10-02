import type { Request, Response } from "express";
import * as service from "./applications.service";
import { idParamSchema, type ListApplicationsQuery } from "./applications.schema";

export async function createHandler(req: Request, res: Response) {
  const application = await service.createApplication(req.user!.id, req.body);
  res.status(201).json({ application });
}

export async function mineHandler(req: Request, res: Response) {
  const applications = await service.listMyApplications(req.user!.id);
  res.json({ applications });
}

export async function listHandler(req: Request, res: Response) {
  const result = await service.listApplications(req.query as unknown as ListApplicationsQuery);
  res.json(result);
}

export async function statsHandler(_req: Request, res: Response) {
  res.json(await service.applicationStats());
}

export async function getHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const application = await service.getApplication(id, req.scope ?? {});
  res.json({ application });
}

export async function decisionHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const application = await service.decide(id, req.user!.id, req.body);
  res.json({ application });
}
