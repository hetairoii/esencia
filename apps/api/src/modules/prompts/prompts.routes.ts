import { Router, type NextFunction, type Request, type Response } from "express";
import { validateBody } from "../../lib/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { profileAnswersSchema, type ProfileAnswersInput } from "./prompts.schemas.js";
import { listActivePrompts, listInterests, replaceProfileAnswers } from "./prompts.service.js";

export const promptsRouter = Router();

promptsRouter.put(
  "/users/me/profile/answers",
  requireAuth,
  validateBody(profileAnswersSchema),
  async (req, res, next) => {
    try {
      const userId = req.userId!;
      const result = await replaceProfileAnswers(userId, req.body as ProfileAnswersInput);
      req.log.info(
        { event: "profile.answers.saved", requestId: req.id, userId },
        "Respuestas del perfil guardadas",
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

promptsRouter.get("/prompts", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await listActivePrompts());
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
