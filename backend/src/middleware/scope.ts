import type { NextFunction, Request, Response } from "express";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      scope?: Record<string, unknown>;
    }
  }
}

/**
 * Forces STUDENT requests down to rows they own, keyed by `ownerField` (e.g.
 * "userId"). SUPER_ADMIN and INSTRUCTOR get no restriction (empty object).
 * Modules must merge req.scope into their Prisma `where` — a client must
 * never be able to widen this via query params.
 */
export function scopeToOwner(ownerField: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.scope = req.user?.role === "STUDENT" ? { [ownerField]: req.user.id } : {};
    next();
  };
}
