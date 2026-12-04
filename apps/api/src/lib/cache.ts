import type { Redis } from "ioredis";
import { logger } from "./logger.js";
import { ensureRedisReady, redis, withTimeout } from "./redis.js";

/** TTL de 5 minutos para el feed de descubrimiento (ADR-0006, DIA-10). */
export const FEED_CACHE_TTL_SECONDS = 300;

export type RedisCacheClient = Pick<Redis, "status" | "connect" | "get" | "set" | "del">;

export function feedCacheKey(userId: string): string {
  return `feed:${userId}`;
}

/**
 * Lee el feed cacheado de un usuario. Si hay cache miss, JSON inválido o Redis
 * no está disponible, devuelve `null` para que el flujo consulte PostgreSQL.
 */
export async function getCachedFeed<T>(userId: string, client: RedisCacheClient = redis): Promise<T | null> {
  const key = feedCacheKey(userId);
  try {
    await ensureRedisReady(client);
    const raw = await withTimeout(client.get(key), 1000, "Timeout leyendo caché de feed");
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    logger.warn({ err, key }, "Fallo leyendo caché de feed en Redis; se usa PostgreSQL");
    return null;
  }
}

/**
 * Almacena el feed de descubrimiento en Redis con expiración explícita (`EX`).
 */
export async function setCachedFeed<T>(
  userId: string,
  data: T,
  ttlSeconds = FEED_CACHE_TTL_SECONDS,
  client: RedisCacheClient = redis,
): Promise<void> {
  const key = feedCacheKey(userId);
  try {
    await ensureRedisReady(client);
    await withTimeout(
      client.set(key, JSON.stringify(data), "EX", ttlSeconds),
      1000,
      "Timeout escribiendo caché de feed",
    );
  } catch (err) {
    logger.warn({ err, key }, "Fallo escribiendo caché de feed en Redis (no bloqueante)");
  }
}

/**
 * Invalida explícitamente la caché del feed (`DEL feed:{userId}`), por ejemplo
 * tras un `POST /likes` o cambio de preferencias (DIA-10).
 */
export async function invalidateFeedCache(userId: string, client: RedisCacheClient = redis): Promise<void> {
  const key = feedCacheKey(userId);
  try {
    await ensureRedisReady(client);
    await withTimeout(client.del(key), 1000, "Timeout invalidando caché de feed");
  } catch (err) {
    logger.warn({ err, key }, "Fallo invalidando caché de feed en Redis (no bloqueante)");
  }
}

export interface CacheAsideResult<T> {
  data: T;
  source: "cache" | "database";
}

/**
 * Implementación reusable del patrón cache-aside (ADR-0006):
 * 1) Intenta leer `feed:{userId}` en Redis.
 * 2) En cache miss o caída de Redis, ejecuta `loader()` (PostgreSQL).
 * 3) Guarda en Redis con TTL de 5 min sin bloquear si Redis falla.
 */
export async function getOrLoadFeed<T>(
  userId: string,
  loader: () => Promise<T>,
  ttlSeconds = FEED_CACHE_TTL_SECONDS,
  client: RedisCacheClient = redis,
): Promise<CacheAsideResult<T>> {
  const cached = await getCachedFeed<T>(userId, client);
  if (cached !== null) {
    return { data: cached, source: "cache" };
  }

  const data = await loader();
  await setCachedFeed(userId, data, ttlSeconds, client);
  return { data, source: "database" };
}
