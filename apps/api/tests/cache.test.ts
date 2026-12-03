import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FEED_CACHE_TTL_SECONDS,
  feedCacheKey,
  getCachedFeed,
  getOrLoadFeed,
  invalidateFeedCache,
  type RedisCacheClient,
} from "../src/lib/cache.js";
import { redis } from "../src/lib/redis.js";

function createFailingCacheClient(): RedisCacheClient {
  return {
    status: "ready",
    connect: async () => {
      throw new Error("Redis caído");
    },
    get: async () => {
      throw new Error("Redis caído");
    },
    set: async () => {
      throw new Error("Redis caído");
    },
    del: async () => {
      throw new Error("Redis caído");
    },
  } as unknown as RedisCacheClient;
}

describe("Caché cache-aside del feed de descubrimiento", () => {
  const userId = "user-cache-test";

  beforeEach(async () => {
    await redis.del(feedCacheKey(userId));
  });

  afterAll(async () => {
    await redis.del(feedCacheKey(userId));
    await redis.quit().catch(() => undefined);
  });

  it("guarda en Redis en miss con TTL de 5 minutos, sirve desde caché en hit e invalida con DEL", async () => {
    const loader = vi.fn(async () => [{ userId: "u2", alias: "Lucía" }]);

    const miss = await getOrLoadFeed(userId, loader);
    expect(miss.source).toBe("database");
    expect(miss.data).toEqual([{ userId: "u2", alias: "Lucía" }]);
    expect(loader).toHaveBeenCalledTimes(1);

    const ttl = await redis.ttl(feedCacheKey(userId));
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(FEED_CACHE_TTL_SECONDS);

    const hit = await getOrLoadFeed(userId, loader);
    expect(hit.source).toBe("cache");
    expect(hit.data).toEqual([{ userId: "u2", alias: "Lucía" }]);
    expect(loader).toHaveBeenCalledTimes(1);

    await invalidateFeedCache(userId);
    expect(await getCachedFeed(userId)).toBeNull();

    const afterInvalidate = await getOrLoadFeed(userId, loader);
    expect(afterInvalidate.source).toBe("database");
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("degrada con gracia consultando al loader si Redis falla", async () => {
    const brokenRedis = createFailingCacheClient();
    const loader = vi.fn(async () => [{ userId: "u3", alias: "Mateo" }]);

    const res = await getOrLoadFeed(userId, loader, FEED_CACHE_TTL_SECONDS, brokenRedis);
    expect(res.source).toBe("database");
    expect(res.data).toEqual([{ userId: "u3", alias: "Mateo" }]);
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
