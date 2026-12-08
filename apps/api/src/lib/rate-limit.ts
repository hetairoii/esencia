import type { Request } from "express";
import rateLimit, { ipKeyGenerator, type ClientRateLimitInfo, type IncrementResponse, type Store } from "express-rate-limit";
import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "./logger.js";
import { ensureRedisReady, redis, withTimeout } from "./redis.js";

/**
 * Script Lua atómico para ventana fija en Redis:
 * incrementa el contador, asigna expiración en el primer hit (o si la clave
 * quedara sin TTL) y devuelve `{ hits, pttlMs }`.
 */
const RATE_LIMIT_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

export type RedisRateLimitClient = Pick<Redis, "status" | "connect" | "eval" | "get" | "decr" | "del" | "pttl">;

export interface RateLimitConsumeResult {
  allowed: boolean;
  totalHits: number;
  resetMs: number;
  degraded: boolean;
}

/**
 * Consume una unidad de cuota en Redis. Si Redis no está disponible, degrada
 * con gracia permitiendo la operación y registrando una advertencia (docs/02-arquitectura.md §5).
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  client: RedisRateLimitClient = redis,
): Promise<RateLimitConsumeResult> {
  try {
    await ensureRedisReady(client);
    const raw = (await withTimeout(
      client.eval(RATE_LIMIT_LUA, 1, key, String(windowMs)),
      1000,
      "Timeout en rate limit de Redis",
    )) as [number | string, number | string];

    const totalHits = Number(raw[0]);
    const rawTtl = Number(raw[1]);
    const resetMs = Number.isFinite(rawTtl) && rawTtl > 0 ? rawTtl : windowMs;

    return {
      allowed: totalHits <= limit,
      totalHits,
      resetMs,
      degraded: false,
    };
  } catch (err) {
    logger.warn({ err, key }, "Rate limit degradado por indisponibilidad de Redis");
    return {
      allowed: true,
      totalHits: 1,
      resetMs: windowMs,
      degraded: true,
    };
  }
}

/**
 * Store de `express-rate-limit` respaldado en Redis con degradación controlada.
 * Evita duplicar contadores entre réplicas de la API (ADR-0006).
 */
export class RedisRateLimitStore implements Store {
  public readonly prefix: string;
  public readonly localKeys = false;
  private windowMs = 60_000;

  constructor(
    prefix: string,
    private readonly client: RedisRateLimitClient = redis,
  ) {
    this.prefix = prefix;
  }

  init(options: { windowMs: number }): void {
    this.windowMs = options.windowMs;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    try {
      await ensureRedisReady(this.client);
      const [hitsRaw, ttlRaw] = await withTimeout(
        Promise.all([this.client.get(this.fullKey(key)), this.client.pttl(this.fullKey(key))]),
        1000,
        "Timeout leyendo contador de rate limit",
      );
      if (hitsRaw === null) return undefined;
      const ttl = ttlRaw > 0 ? ttlRaw : this.windowMs;
      return {
        totalHits: Number(hitsRaw),
        resetTime: new Date(Date.now() + ttl),
      };
    } catch (err) {
      logger.warn({ err, key: this.fullKey(key) }, "No se pudo consultar el rate limit en Redis");
      return undefined;
    }
  }

  async increment(key: string): Promise<IncrementResponse> {
    const result = await consumeRateLimit(this.fullKey(key), Number.MAX_SAFE_INTEGER, this.windowMs, this.client);
    return {
      totalHits: result.totalHits,
      resetTime: new Date(Date.now() + result.resetMs),
    };
  }

  async decrement(key: string): Promise<void> {
    try {
      await ensureRedisReady(this.client);
      await withTimeout(this.client.decr(this.fullKey(key)), 1000, "Timeout decrementando rate limit");
    } catch (err) {
      logger.warn({ err, key: this.fullKey(key) }, "No se pudo decrementar el rate limit en Redis");
    }
  }

  async resetKey(key: string): Promise<void> {
    try {
      await ensureRedisReady(this.client);
      await withTimeout(this.client.del(this.fullKey(key)), 1000, "Timeout reiniciando rate limit");
    } catch (err) {
      logger.warn({ err, key: this.fullKey(key) }, "No se pudo reiniciar el rate limit en Redis");
    }
  }
}

export interface LimiterFactoryOptions {
  prefix: string;
  windowMs: number;
  limit: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
  client?: RedisRateLimitClient;
  enableInTests?: boolean;
}

export function createRedisRateLimiter(options: LimiterFactoryOptions) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    store: new RedisRateLimitStore(options.prefix, options.client),
    keyGenerator: options.keyGenerator,
    skip: () => !options.enableInTests && env.NODE_ENV === "test",
    validate: { xForwardedForHeader: false },
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: options.message ?? "Demasiados intentos, inténtalo más tarde",
        },
      });
    },
  });
}

/** 10 intentos cada 15 min por IP en login y registro (docs/04-api.md §10). */
export const credentialsLimiter = createRedisRateLimiter({
  prefix: "rl:auth:",
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

/** 60 solicitudes por hora por usuario en POST /likes (docs/04-api.md §10). */
export const likesLimiter = createRedisRateLimiter({
  prefix: "rl:likes:",
  windowMs: 60 * 60 * 1000,
  limit: 60,
  message: "Has alcanzado el límite de reacciones por hora",
  keyGenerator: (req) => req.userId ?? (req.ip ? ipKeyGenerator(req.ip) : "anonymous"),
});

export const CHAT_MESSAGE_LIMIT = 30;
export const CHAT_MESSAGE_WINDOW_MS = 60 * 1000;

/** 30 mensajes por minuto por usuario en Socket.IO `message:send` (docs/04-api.md §10). */
export function consumeChatMessageLimit(
  userId: string,
  client: RedisRateLimitClient = redis,
): Promise<RateLimitConsumeResult> {
  return consumeRateLimit(`rl:chat:msg:${userId}`, CHAT_MESSAGE_LIMIT, CHAT_MESSAGE_WINDOW_MS, client);
}
