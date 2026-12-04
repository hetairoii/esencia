import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

/**
 * Cliente de Redis como singleton — usado por discovery (caché del feed),
 * el rate limiter y el adaptador de Socket.IO (ver docs/02-arquitectura.md
 * y ADR-0006 en docs/adr/0006-redis-en-upstash.md).
 *
 * `maxRetriesPerRequest: null` evita que ioredis lance en cada comando si
 * Redis está temporalmente caído; el resto del sistema debe degradar con
 * gracia (ver docs/02-arquitectura.md, sección 5) en vez de caerse.
 */
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
});

redis.on("error", (err: Error) => {
  logger.warn({ err }, "Error de conexión a Redis (el sistema puede degradar con gracia)");
});

/** Ejecuta una promesa con límite de tiempo para evitar bloqueos si Redis no responde. */
export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Garantiza que un cliente ioredis esté listo antes de operar y evita que las
 * peticiones HTTP queden bloqueadas en la cola offline si Redis está caído.
 */
export async function ensureRedisReady(
  client: Pick<Redis, "status" | "connect"> = redis,
  timeoutMs = 1000,
): Promise<void> {
  if (client.status === "ready") return;
  if (client.status === "wait" || client.status === "end") {
    await withTimeout(client.connect(), timeoutMs, "Timeout conectando a Redis");
    return;
  }
  throw new Error(`Redis no disponible (estado: ${client.status})`);
}

export async function checkRedisConnection(): Promise<boolean> {
  try {
    await ensureRedisReady(redis);
    const pong = await withTimeout(redis.ping(), 1000, "Timeout en PING de Redis");
    return pong === "PONG";
  } catch (err) {
    logger.error({ err }, "Fallo de conexión a Redis");
    return false;
  }
}
