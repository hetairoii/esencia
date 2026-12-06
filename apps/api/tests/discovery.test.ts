import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { feedCacheKey } from "../src/lib/cache.js";
import { prisma } from "../src/lib/prisma.js";
import { redis } from "../src/lib/redis.js";
import { signAccessToken } from "../src/modules/auth/tokens.js";
import {
  MIN_DISCOVERABLE_ANSWERS,
  MIN_DISCOVERABLE_BIO_LENGTH,
} from "../src/modules/users/users.schemas.js";
import { recomputeDiscoverable } from "../src/modules/users/users.service.js";

const app = createApp();

const baseBio =
  "Disfruto conversar con calma sobre libros, música en vivo, cine independiente y arquitectura. " +
  "Me gusta caminar por la ciudad sin prisa, probar cafés nuevos los fines de semana y cocinar " +
  "recetas caseras con amigos. Busco una conexión honesta donde el diálogo y la curiosidad pesen más. ";

const validBio = baseBio.repeat(
  Math.ceil(MIN_DISCOVERABLE_BIO_LENGTH / baseBio.length) + 1,
);

interface SeedUserOptions {
  alias: string;
  birthDate?: string;
  city?: string;
  gender?: string;
  lookingForGender?: string;
  prefCity?: string;
  prefLookingForGender?: string;
  minAge?: number;
  maxAge?: number;
  withAnswers?: boolean;
}

async function createDiscoverableUser(
  promptIds: string[],
  opts: SeedUserOptions,
): Promise<{ userId: string; token: string }> {
  const user = await prisma.user.create({
    data: {
      email: `${opts.alias.toLowerCase()}-${Math.random().toString(36).slice(2)}@example.com`,
      passwordHash: "unused",
      birthDate: new Date(opts.birthDate ?? "1998-06-15"),
      profile: {
        create: {
          alias: opts.alias,
          city: opts.city ?? "Caracas",
          gender: opts.gender ?? "mujer",
          lookingForGender: opts.lookingForGender ?? "hombre",
          relationshipType: "relacion_seria",
          bio: validBio,
        },
      },
      preference: {
        create: {
          minAge: opts.minAge ?? 24,
          maxAge: opts.maxAge ?? 35,
          city: opts.prefCity ?? opts.city ?? "Caracas",
          lookingForGender: opts.prefLookingForGender ?? opts.lookingForGender ?? "hombre",
        },
      },
    },
    select: { id: true, profile: { select: { id: true } } },
  });

  if (opts.withAnswers !== false && user.profile) {
    await prisma.profileAnswer.createMany({
      data: promptIds.slice(0, MIN_DISCOVERABLE_ANSWERS).map((promptId, idx) => ({
        profileId: user.profile!.id,
        promptId,
        answer: `Respuesta ${idx + 1} de ${opts.alias}`,
      })),
    });
  }

  await recomputeDiscoverable(user.id);
  return { userId: user.id, token: signAccessToken(user.id) };
}

let promptIds: string[] = [];

beforeEach(async () => {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "users", "interests", "prompts" CASCADE');
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.flushdb();
  } catch {
    /* degradación controlada si Redis no responde */
  }

  const prompts = await Promise.all(
    Array.from({ length: MIN_DISCOVERABLE_ANSWERS }, (_, idx) =>
      prisma.prompt.create({ data: { text: `Pregunta ${idx + 1}` } }),
    ),
  );
  promptIds = prompts.map((p) => p.id);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/v1/discovery/feed", () => {
  it("exige autenticación con 401", async () => {
    await request(app).get("/api/v1/discovery/feed").expect(401);
  });

  it("devuelve 403 si el usuario aún no es descubrible", async () => {
    const incomplete = await createDiscoverableUser(promptIds, {
      alias: "Incompleta",
      withAnswers: false,
    });

    const res = await request(app)
      .get("/api/v1/discovery/feed")
      .set("Authorization", `Bearer ${incomplete.token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("filtra por preferencias mutuas, guarda caché feed:{userId} y omite datos privados", async () => {
    const ana = await createDiscoverableUser(promptIds, {
      alias: "Ana",
      birthDate: "1998-05-10",
      city: "Caracas",
      gender: "mujer",
      lookingForGender: "hombre",
      minAge: 25,
      maxAge: 34,
    });

    const carlos = await createDiscoverableUser(promptIds, {
      alias: "Carlos",
      birthDate: "1996-03-20",
      city: "Caracas",
      gender: "hombre",
      lookingForGender: "mujer",
      minAge: 25,
      maxAge: 32,
    });

    await createDiscoverableUser(promptIds, {
      alias: "LuisValencia",
      birthDate: "1996-03-20",
      city: "Valencia",
      gender: "hombre",
      lookingForGender: "mujer",
    });

    await createDiscoverableUser(promptIds, {
      alias: "PedroEdad",
      birthDate: "1996-03-20",
      city: "Caracas",
      gender: "hombre",
      lookingForGender: "mujer",
      minAge: 35,
      maxAge: 45,
    });

    await createDiscoverableUser(promptIds, {
      alias: "DiegoSinRespuestas",
      birthDate: "1996-03-20",
      city: "Caracas",
      gender: "hombre",
      lookingForGender: "mujer",
      withAnswers: false,
    });

    const res = await request(app)
      .get("/api/v1/discovery/feed?limit=10")
      .set("Authorization", `Bearer ${ana.token}`)
      .expect(200);

    expect(res.body.profiles).toHaveLength(1);
    const candidate = res.body.profiles[0];
    expect(candidate.userId).toBe(carlos.userId);
    expect(candidate.profile.alias).toBe("Carlos");
    expect(typeof candidate.profile.age).toBe("number");
    expect(candidate.profile.answers).toHaveLength(MIN_DISCOVERABLE_ANSWERS);
    expect(candidate).not.toHaveProperty("email");
    expect(candidate).not.toHaveProperty("passwordHash");
    expect(candidate.profile).not.toHaveProperty("birthDate");

    const cachedRaw = await redis.get(feedCacheKey(ana.userId));
    expect(cachedRaw).not.toBeNull();
  });

  it("respeta el parámetro limit y excluye vistos, matches o bloqueados en ambos sentidos", async () => {
    const ana = await createDiscoverableUser(promptIds, {
      alias: "Ana",
      gender: "mujer",
      lookingForGender: "hombre",
    });

    const visto = await createDiscoverableUser(promptIds, {
      alias: "Visto",
      gender: "hombre",
      lookingForGender: "mujer",
    });
    const conMatch = await createDiscoverableUser(promptIds, {
      alias: "ConMatch",
      gender: "hombre",
      lookingForGender: "mujer",
    });
    const bloqueadoPorAna = await createDiscoverableUser(promptIds, {
      alias: "BloqueadoPorAna",
      gender: "hombre",
      lookingForGender: "mujer",
    });
    const bloqueoAAna = await createDiscoverableUser(promptIds, {
      alias: "BloqueoAAna",
      gender: "hombre",
      lookingForGender: "mujer",
    });
    const visible = await createDiscoverableUser(promptIds, {
      alias: "Visible",
      gender: "hombre",
      lookingForGender: "mujer",
    });

    await prisma.like.create({
      data: { fromUserId: ana.userId, toUserId: visto.userId, type: "PASS" },
    });
    await prisma.match.create({
      data: { userAId: ana.userId, userBId: conMatch.userId },
    });

    // Primero carga con limit=2 y puebla caché feed:{userId} en Redis
    const first = await request(app)
      .get("/api/v1/discovery/feed?limit=2")
      .set("Authorization", `Bearer ${ana.token}`)
      .expect(200);
    expect(first.body.profiles).toHaveLength(2);

    // Bloqueos en ambos sentidos deben excluir inmediatamente incluso con caché previa
    await request(app)
      .post("/api/v1/blocks")
      .set("Authorization", `Bearer ${ana.token}`)
      .send({ userId: bloqueadoPorAna.userId })
      .expect(204);

    await request(app)
      .post("/api/v1/blocks")
      .set("Authorization", `Bearer ${bloqueoAAna.token}`)
      .send({ userId: ana.userId })
      .expect(204);

    const second = await request(app)
      .get("/api/v1/discovery/feed")
      .set("Authorization", `Bearer ${ana.token}`)
      .expect(200);

    expect(second.body.profiles).toHaveLength(1);
    expect(second.body.profiles[0].userId).toBe(visible.userId);
  });
});