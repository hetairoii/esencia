import { Router, type NextFunction, type Request, type Response } from "express";
import { listActivePrompts, listInterests } from "./prompts.service.js";

export const promptsRouter = Router();

promptsRouter.get("/prompts", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const prompts = await listActivePrompts();
    res.json({ prompts });
  } catch (err) {
    next(err);
  }
});

promptsRouter.get("/interests", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const interests = await listInterests();
    res.json({ interests });
  } catch (err) {
    next(err);
  }
});