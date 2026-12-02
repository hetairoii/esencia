import { Router } from "express";
import { validateBody } from "../../lib/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  blockUserSchema,
  createReportSchema,
  type BlockUserInput,
  type CreateReportInput,
} from "./safety.schemas.js";
import { blockUser, reportUser, unblockUser } from "./safety.service.js";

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

safetyRouter.post("/reports", requireAuth, validateBody(createReportSchema), async (req, res, next) => {
  try {
    const { userId, reason, details } = req.body as CreateReportInput;
    const report = await reportUser(req.userId!, userId, reason, details);
    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});