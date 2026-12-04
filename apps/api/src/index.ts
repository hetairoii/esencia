import "dotenv/config";
import { createServer } from "node:http";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { redis } from "./lib/redis.js";
import { createApp } from "./app.js";
import { initSentry } from "./lib/sentry.js";
import { createChatServer } from "./modules/chat/chat.gateway.js";

const sentry = await initSentry();
const app = createApp(undefined, logger, sentry);
const httpServer = createServer(app);

/**
 * El servidor de Socket.IO se monta sobre el mismo servidor HTTP que Express
 * (mismo puerto, mismo contenedor) con el namespace `/chat`, autenticación por
 * JWT en el handshake y adaptador de Redis para escalado horizontal (ADR-0005).
 */
const chatServer = await createChatServer(httpServer);
export const io = chatServer.io;

httpServer.listen(env.PORT, () => {
  logger.info(`🚀 API de Esencia escuchando en el puerto ${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal: string) {
  logger.info(`Señal ${signal} recibida, cerrando servidor...`);
  await chatServer.close();
  await Promise.allSettled([prisma.$disconnect(), redis.quit(), sentry?.close(2000)]);
  httpServer.close(() => {
    logger.info("Servidor cerrado correctamente");
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));