
import { Router } from "express";
import { validateBody } from "../../lib/validate.js";
import { likesLimiter } from "../../lib/rate-limit.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { emitMatchCreated } from "../chat/chat.gateway.js";
import {
  createLikeSchema,
  type CreateLikeInput,
} from "./likes.schemas.js";
import { createLike, listMatches } from "./likes.service.js";

export const likesRouter = Router();

/**
 * POST /api/v1/likes
 * Registra una reacción y detecta un posible match.
 */
likesRouter.post(
  "/likes",
  requireAuth,
  likesLimiter,
  validateBody(createLikeSchema),
  async (req, res, next) => {
    try {
      const input = req.body as CreateLikeInput;
      const result = await createLike(req.userId!, input);
      if (result.match) {
        try {
          emitMatchCreated(req.userId!, {
            matchId: result.matchId,
            userId: input.toUserId,
          });

          emitMatchCreated(input.toUserId, {
            matchId: result.matchId,
            userId: req.userId!,
          });
        } catch (err) {
          req.log.warn(
            { err, matchId: result.matchId },
            "No se pudo emitir la notificación del match",
          );
        }
      }

      req.log.info(
        {
          event: "likes.reaction.created",
          requestId: req.id,
          userId: req.userId,
          type: input.type,
          match: result.match,
        },
        "Reacción registrada",
      );

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

/**
 * GET /api/v1/matches
 * Lista los matches del usuario autenticado.
 */
likesRouter.get("/matches", requireAuth, async (req, res, next) => {
  try {
    const matches = await listMatches(req.userId!);

    res.status(200).json({ matches });
  } catch (err) {
    next(err);
  }
});
