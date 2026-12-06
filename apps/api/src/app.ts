import { randomUUID } from "node:crypto";
import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import type { Logger } from "pino";
import { ZodError } from "zod";
import { pinoHttp } from "pino-http";
import { corsOrigins, env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { AppError } from "./lib/errors.js";
import { zodDetails } from "./lib/validate.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { promptsRouter } from "./modules/prompts/prompts.routes.js";
import { safetyRouter } from "./modules/safety/safety.routes.js";
import type { NodeClient } from "@sentry/node";
import { discoveryRouter } from "./modules/discovery/discovery.routes.js";
import { chatRouter } from "./modules/chat/chat.routes.js";
import { likesRouter } from "./modules/likes-matches/likes.routes.js";

/**
 * Configuración de Express. Separado de index.ts para poder importar `app`
 * directamente en las pruebas (supertest) sin levantar un socket real ni
 * el servidor de Socket.IO.
 */
export function createApp(
  extendRoutes?: (app: Express) => void,
  appLogger: Logger = logger,
  sentry?: Pick<NodeClient, "captureException">,
): Express {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());
  app.use(
    pinoHttp({
      logger: appLogger,
      genReqId: (req, res) => {
        const incomingId = req.headers["x-request-id"];
        const id =
          typeof incomingId === "string" && incomingId.trim().length > 0 && incomingId.trim().length <= 128
            ? incomingId.trim()
            : randomUUID();
        res.setHeader("x-request-id", id);
        return id;
      },
      customProps: (req) => ({
        requestId: req.id,
        userId: (req as Request).userId ?? null,
      }),
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url?.split("?", 1)[0],
          };
        },
        res(res) {
          return {
            statusCode: res.statusCode,
          };
        },
      },
    }),
  );

  app.use("/api/v1", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1", usersRouter);
  app.use("/api/v1", promptsRouter);
  app.use("/api/v1", safetyRouter);
  app.use("/api/v1", discoveryRouter);
  app.use("/api/v1", chatRouter);
  app.use("/api/v1", likesRouter);

  // A medida que se implementen los módulos (docs/07-plan-trabajo.md),
  // sus routers se montan aquí, por ejemplo:
  // app.use("/api/v1", usersRouter);
  // ...

  // Gancho para montar rutas adicionales antes del 404 (lo usan las pruebas para
  // registrar rutas protegidas de ejemplo sin tocar la aplicación real).
  extendRoutes?.(app);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Recurso no encontrado" } });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    // express.json() rechaza JSON mal formado antes de llegar a las rutas.
    if (err instanceof SyntaxError && "type" in err && err.type === "entity.parse.failed") {
      res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "JSON inválido" } });
      return;
    }
    if (err instanceof AppError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Datos de entrada inválidos", details: zodDetails(err) } });
      return;
    }
    appLogger.error({ err, requestId: req.id, userId: req.userId ?? null }, "Error no controlado");
    sentry?.captureException(err, { captureContext: { tags: { requestId: String(req.id) } } });
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Error interno del servidor" } });
  });

  return app;
}
