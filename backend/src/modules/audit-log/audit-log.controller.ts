import type { Request, Response } from "express";
import * as service from "./audit-log.service";
import type { ListAuditLogQuery } from "./audit-log.schema";

export async function listHandler(req: Request, res: Response) {
  const result = await service.listAuditLog(req.query as unknown as ListAuditLogQuery);
  res.json(result);
}

export async function facetsHandler(_req: Request, res: Response) {
  res.json(await service.listAuditLogFacets());
}
