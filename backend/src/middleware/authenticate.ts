import type { NextFunction, Request, Response } from "express";
import type { User } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { verifyToken } from "../lib/jwt";
import { AppError } from "../lib/errors";
import { setRequestActor } from "../lib/request-context";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Re-fetches the user from the database on every request so role and active
// state are always live — never trust the role/claims baked into the token.
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "UNAUTHENTICATED", "Missing or invalid Authorization header");
    }

    const token = header.slice("Bearer ".length);
    const payload = verifyToken(token);

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.archivedAt || !user.isActive) {
      throw new AppError(401, "UNAUTHENTICATED", "Invalid session");
    }

    req.user = user;
    setRequestActor(user.id);
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError(401, "UNAUTHENTICATED", "Invalid or expired token"));
  }
}
