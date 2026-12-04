import { Router, type NextFunction, type Request, type Response } from "express";
import { badRequest } from "../../lib/errors.js";
import { zodDetails } from "../../lib/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import { discoveryQuerySchema } from "./discovery.schemas.js";
import { getDiscoveryFeed } from "./discovery.service.js";

export const discoveryRouter = Router();

discoveryRouter.get(
  "/discovery/feed",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = discoveryQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        return next(badRequest("Parámetros de consulta inválidos", zodDetails(parsed.error)));
      }

      const profiles = await getDiscoveryFeed(req.userId!, parsed.data.limit);
      res.status(200).json({ profiles });
    } catch (err) {
      next(err);
    }
  },
);