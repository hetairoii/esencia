
import { Router } from "express";
import { validateBody } from "../../lib/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";

import {
  blockUserSchema,
  createReportSchema,
  type BlockUserInput,
  type CreateReportInput,
} from "./safety.schemas.js";

import {
  blockUser,
  listBlockedUsers,
  reportUser,
  unblockUser,
} from "./safety.service.js";

export const safetyRouter = Router();

/**
 * NUEVO
 * GET /api/v1/blocks
 *
 * Devuelve los bloqueos del usuario autenticado.
 */
safetyRouter.get(
  "/blocks",
  requireAuth,
  async (req, res, next) => {
    try {
      const blocks = await listBlockedUsers(req.userId!);

      res.status(200).json({ blocks });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * POST /api/v1/blocks
 *
 * Bloquea a un usuario.
 */
safetyRouter.post(
  "/blocks",
  requireAuth,
  validateBody(blockUserSchema),
  async (req, res, next) => {
    try {
      const { userId } = req.body as BlockUserInput;

      await blockUser(req.userId!, userId);

      req.log.info(
        {
          event: "safety.block.applied",
          requestId: req.id,
          userId: req.userId,
        },
        "Bloqueo aplicado",
      );

      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
);

/**
 * DELETE /api/v1/blocks/:userId
 *
 * Retira el bloqueo de un usuario.
 */
safetyRouter.delete(
  "/blocks/:userId",
  requireAuth,
  async (req, res, next) => {
    try {
      const { userId } = blockUserSchema.parse(req.params);

      await unblockUser(req.userId!, userId);

      req.log.info(
        {
          event: "safety.block.cleared",
          requestId: req.id,
          userId: req.userId,
        },
        "Desbloqueo completado",
      );

      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
);

/**
 * POST /api/v1/reports
 *
 * Registra un reporte de seguridad.
 */
safetyRouter.post(
  "/reports",
  requireAuth,
  validateBody(createReportSchema),
  async (req, res, next) => {
    try {
      const {
        userId,
        reason,
        details,
      } = req.body as CreateReportInput;

      const report = await reportUser(
        req.userId!,
        userId,
        reason,
        details,
      );

      req.log.info(
        {
          event: "safety.report.created",
          requestId: req.id,
          userId: req.userId,
        },
        "Reporte registrado",
      );

      res.status(201).json({ report });
    } catch (err) {
      next(err);
    }
  },
);
