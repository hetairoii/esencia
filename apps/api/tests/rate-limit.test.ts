import express from "express";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  CHAT_MESSAGE_LIMIT,
  consumeChatMessageLimit,
  consumeRateLimit,
  createRedisRateLimiter,
  type RedisRateLimitClient,
} from "../src/lib/rate-limit.js";
import { redis } from "../src/lib/redis.js";

function createFailingRedisClient(): RedisRateLimitClient {
  return {
    status: "ready",
    connect: async () => {
      throw new Error("Redis caído");
    },
    eval: async () => {
      throw new Error("Redis caído");
    },
    get: async () => {
      throw new Error("Redis caído");
    },
    decr: async () => {
      throw new Error("Redis caído");
    },
    del: async () => {
      throw new Error("Redis caído");
    },
    pttl: async () => {
      throw new Error("Redis caído");
    },
  } as unknown as RedisRateLimitClient;
}

describe("Rate limiting respaldado en Redis", () => {
  beforeEach(async () => {
    const keys = await redis.keys("rl:test:*");
    if (keys.length > 0) await redis.del(...keys);
    await redis.del("rl:chat:msg:user-rate-limit-test");
  });

  afterAll(async () => {
    const keys = await redis.keys("rl:test:*");
    if (keys.length > 0) await redis.del(...keys);
    await redis.del("rl:chat:msg:user-rate-limit-test");
    await redis.quit().catch(() => undefined);
  });

  it("permite hasta el límite configurado y rechaza al superarlo con 429 RATE_LIMITED", async () => {
    const app = express();
    app.use(
      "/limited",
      createRedisRateLimiter({
        prefix: "rl:test:http:",
        windowMs: 60_000,
        limit: 2,
        enableInTests: true,
        keyGenerator: () => "client-1",
      }),
      (_req, res) => res.json({ ok: true }),
    );

    const first = await request(app).get("/limited");
    const second = await request(app).get("/limited");
    const third = await request(app).get("/limited");

    expect(first.status).toBe(200);
    expect(first.headers["ratelimit"]).toBeDefined();
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMITED");
  });

  it("aplica el límite de 30 mensajes por minuto en chat", async () => {
    const userId = "user-rate-limit-test";
    for (let i = 1; i <= CHAT_MESSAGE_LIMIT; i += 1) {
      const res = await consumeChatMessageLimit(userId);
      expect(res.allowed).toBe(true);
      expect(res.totalHits).toBe(i);
    }

    const blocked = await consumeChatMessageLimit(userId);
    expect(blocked.allowed).toBe(false);
    expect(blocked.totalHits).toBe(CHAT_MESSAGE_LIMIT + 1);
  });

  it("degrada con gracia permitiendo tráfico cuando Redis no responde", async () => {
    const brokenRedis = createFailingRedisClient();

    const direct = await consumeRateLimit("rl:test:broken", 1, 60_000, brokenRedis);
    expect(direct.allowed).toBe(true);
    expect(direct.degraded).toBe(true);

    const app = express();
    app.use(
      "/degraded",
      createRedisRateLimiter({
        prefix: "rl:test:degraded:",
        windowMs: 60_000,
        limit: 1,
        client: brokenRedis,
        enableInTests: true,
      }),
      (_req, res) => res.json({ ok: true }),
    );

    const r1 = await request(app).get("/degraded");
    const r2 = await request(app).get("/degraded");
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
  });
});
