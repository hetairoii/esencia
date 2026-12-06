import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../auth/auth.middleware.js";
import { emitMessageRead } from "./chat.gateway.js";
import { listMessagesQuerySchema, matchParamsSchema } from "./chat.schemas.js";
import * as chatService from "./chat.service.js";

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

export const chatRouter = Router();

/**
 * GET /api/v1/matches/:matchId/messages?cursor=&limit=
 * Devuelve el historial paginado de mensajes de un match verificando pertenencia.
 */
chatRouter.get(
  "/matches/:matchId/messages",
  requireAuth,
  wrap(async (req, res) => {
    const { matchId } = matchParamsSchema.parse(req.params);
    const query = listMessagesQuerySchema.parse(req.query);
    const result = await chatService.listMatchMessages(req.userId!, matchId, query);
    res.status(200).json(result);
  }),
);

/**
 * POST /api/v1/matches/:matchId/messages/read
 * Marca como leídos los mensajes recibidos del match y notifica por WebSocket
 * al otro participante si tiene sesión activa (docs/04-api.md §8).
 */
chatRouter.post(
  "/matches/:matchId/messages/read",
  requireAuth,
  wrap(async (req, res) => {
    const { matchId } = matchParamsSchema.parse(req.params);
    const result = await chatService.markMessagesAsRead(req.userId!, matchId, String(req.id));

    emitMessageRead(result.peerUserId, {
      matchId: result.matchId,
      readerId: result.readerId,
      readAt: result.readAt,
    });

    res.status(200).json({
      matchId: result.matchId,
      updatedCount: result.updatedCount,
      readAt: result.readAt,
    });
  }),
);
