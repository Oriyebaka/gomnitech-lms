import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./lib/env";
import { runWithRequestContext } from "./lib/request-context";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./modules/auth/auth.routes";
import { trainingsRouter } from "./modules/trainings/trainings.routes";
import { applicationsRouter } from "./modules/applications/applications.routes";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());

app.use((req: Request, _res: Response, next: NextFunction) => {
  runWithRequestContext({ actorId: null, ip: req.ip ?? null }, next);
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "gomnitech-lms-backend" });
});

app.use("/api/auth", authRouter);
app.use("/api/trainings", trainingsRouter);
app.use("/api/applications", applicationsRouter);

// Further module routes are mounted here as they are built (see CLAUDE.md phases 5+).

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

app.use(errorHandler);
