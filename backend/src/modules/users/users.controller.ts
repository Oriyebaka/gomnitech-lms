import type { Request, Response } from "express";
import * as service from "./users.service";
import { idParamSchema, type ListUsersQuery } from "./users.schema";

export async function listHandler(req: Request, res: Response) {
  const result = await service.listUsers(req.query as unknown as ListUsersQuery);
  res.json(result);
}

export async function updateHandler(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const user = await service.updateUser(id, req.user!.id, req.body);
  res.json({ user });
}
