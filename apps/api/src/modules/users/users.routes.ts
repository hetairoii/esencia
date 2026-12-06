import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  upsertPreferencesSchema,
  upsertProfileSchema,
} from "./users.schemas.js";
import {
  deleteMyAccount,
  getMe,
  listInterests,
  upsertMyPreferences,
  upsertMyProfile,
} from "./users.service.js";

export const usersRouter = Router();

usersRouter.get(
  "/users/me",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const me = await getMe(req.userId!);
      res.status(200).json(me);
    } catch (err) {
      next(err);
    }
  },
);

usersRouter.delete(
  "/users/me",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteMyAccount(req.userId!);
      req.log.info({ event: "users.account.deleted", requestId: req.id, userId: req.userId }, "Cuenta dada de baja");
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

usersRouter.put(
  "/users/me/profile",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = upsertProfileSchema.parse(req.body);
      const profile = await upsertMyProfile(req.userId!, data);
      req.log.info({ event: "users.profile.saved", requestId: req.id, userId: req.userId }, "Perfil guardado");
      res.status(200).json({ profile });
    } catch (err) {
      next(err);
    }
  },
);

usersRouter.put(
  "/users/me/preferences",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = upsertPreferencesSchema.parse(req.body);
      const result = await upsertMyPreferences(req.userId!, data);
      req.log.info({ event: "users.preferences.saved", requestId: req.id, userId: req.userId }, "Preferencias guardadas");
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

usersRouter.get(
  "/interests",
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const interests = await listInterests();
      res.status(200).json({ interests });
    } catch (err) {
      next(err);
    }
  },
);
