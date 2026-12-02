import { Router } from "express";
import { validateBody } from "../../lib/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { blockUserSchema, type BlockUserInput } from "./safety.schemas.js";
import { blockUser, unblockUser } from "./safety.service.js";

export const safetyRouter = Router();

safetyRouter.post("/blocks", requireAuth, validateBody(blockUserSchema), async (req, res, next) => {
  try {
    const { userId } = req.body as BlockUserInput;
    await blockUser(req.userId!, userId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

safetyRouter.delete("/blocks/:userId", requireAuth, async (req, res, next) => {
  try {
    const { userId } = blockUserSchema.parse(req.params);
    await unblockUser(req.userId!, userId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
