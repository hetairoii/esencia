
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { redis } from "../src/lib/redis.js";
import { feedCacheKey } from "../src/lib/cache.js";
import { signAccessToken } from "../src/modules/auth/tokens.js";
import { env } from "../src/config/env.js";

const app = createApp();
const likesPath = "/api/v1/likes";
const matchesPath = "/api/v1/matches";

afterAll(async () => {
  await prisma.$disconnect();
  await redis.quit().catch(() => undefined);
});

/**
 * Crea un usuario de prueba con su perfil.
 */
async function createUser(alias: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "unused",
      birthDate: new Date("1998-05-20"),
      profile: {
        create: {
          alias,
          city: "Caracas",
          gender: "mujer",
          lookingForGender: "hombre",
          relationshipType: "relacion_seria",
          bio: "Biografía de prueba. ".repeat(20),
          isDiscoverable: true,
        },
      },
    },
    include: {
      profile: true,
    },
  });

  return user;
}

function postLike(
  fromUserId: string,
  body: Record<string, unknown>,
) {
  return request(app)
    .post(likesPath)
    .set("Authorization", `Bearer ${signAccessToken(fromUserId)}`)
    .send(body);
}

function getMatches(userId: string) {
  return request(app)
    .get(matchesPath)
    .set("Authorization", `Bearer ${signAccessToken(userId)}`);
}

describe("Módulo likes-matches", () => {
  it("exige autenticación para registrar reacciones y listar matches", async () => {
    await request(app)
      .post(likesPath)
      .send({
        toUserId: randomUUID(),
        type: "LIKE",
      })
      .expect(401);

    await request(app)
      .get(matchesPath)
      .expect(401);
  });

  it("registra un LIKE sin crear match cuando no existe reciprocidad", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const res = await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(200);

    expect(res.body).toEqual({ match: false });

    const saved = await prisma.like.findFirst({
      where: {
        fromUserId: alice.id,
        toUserId: bob.id,
      },
    });

    expect(saved?.type).toBe("LIKE");
  });

  it("registra un PASS sin crear match", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await postLike(bob.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(200);

    const res = await postLike(alice.id, {
      toUserId: bob.id,
      type: "PASS",
    }).expect(200);

    expect(res.body).toEqual({ match: false });

    const saved = await prisma.like.findFirst({
      where: {
        fromUserId: alice.id,
        toUserId: bob.id,
      },
    });

    expect(saved?.type).toBe("PASS");
  });

  it("crea un match cuando el LIKE es recíproco", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(200);

    const res = await postLike(bob.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(200);

    expect(res.body.match).toBe(true);
    expect(res.body.matchId).toBeDefined();

    const match = await prisma.match.findUniqueOrThrow({
      where: { id: res.body.matchId },
    });

    const userAId =
      alice.id < bob.id ? alice.id : bob.id;

    const userBId =
      alice.id < bob.id ? bob.id : alice.id;

    expect(match.userAId).toBe(userAId);
    expect(match.userBId).toBe(userBId);
  });

  it("rechaza reacciones duplicadas con 409", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const body = {
      toUserId: bob.id,
      type: "LIKE",
    };

    await postLike(alice.id, body).expect(200);
    await postLike(alice.id, body).expect(409);
  });

  it("rechaza reacciones al propio usuario", async () => {
    const alice = await createUser("Alice");

    await postLike(alice.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(400);
  });

  it("rechaza destinatarios inexistentes o eliminados", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await postLike(alice.id, {
      toUserId: randomUUID(),
      type: "LIKE",
    }).expect(404);

    await prisma.user.update({
      where: { id: bob.id },
      data: { deletedAt: new Date() },
    });

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(404);
  });

  it("rechaza reacciones cuando existe un bloqueo en cualquier dirección", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await prisma.block.create({
      data: {
        blockerId: alice.id,
        blockedId: bob.id,
      },
    });

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(404);

    await postLike(bob.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(404);
    expect(await prisma.like.count({
      where: { fromUserId: { in: [alice.id, bob.id] }, toUserId: { in: [alice.id, bob.id] } },
    })).toBe(0);
  });

  it("impide completar un match recíproco hasta que se retire el bloqueo", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");
    const aliceLike = { toUserId: bob.id, type: "LIKE" };
    await postLike(bob.id, { toUserId: alice.id, type: "LIKE" }).expect(200);

    const block = await prisma.block.create({ data: { blockerId: bob.id, blockedId: alice.id } });
    await postLike(alice.id, aliceLike).expect(404);
    expect((await getMatches(alice.id).expect(200)).body.matches).toEqual([]);

    await prisma.block.delete({ where: { id: block.id } });
    const result = await postLike(alice.id, aliceLike).expect(200);
    expect(result.body).toMatchObject({ match: true, matchId: expect.any(String) });
  });

  it("registra un LIKE con respuesta citada y comentario", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const prompt = await prisma.prompt.create({
      data: { text: "¿Cuál es tu pasatiempo favorito?" },
    });

    const answer = await prisma.profileAnswer.create({
      data: {
        profileId: bob.profile!.id,
        promptId: prompt.id,
        answer: "Leer y escuchar música",
      },
    });

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
      answerId: answer.id,
      comment: "También disfruto mucho leer",
    }).expect(200);

    const saved = await prisma.like.findFirstOrThrow({
      where: {
        fromUserId: alice.id,
        toUserId: bob.id,
      },
    });

    expect(saved.answerId).toBe(answer.id);
    expect(saved.comment).toBe("También disfruto mucho leer");
  });

  it("rechaza respuestas citadas de otro perfil", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");
    const carol = await createUser("Carol");

    const prompt = await prisma.prompt.create({
      data: { text: "Pregunta de prueba" },
    });

    const answer = await prisma.profileAnswer.create({
      data: {
        profileId: carol.profile!.id,
        promptId: prompt.id,
        answer: "Respuesta de Carol",
      },
    });

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
      answerId: answer.id,
    }).expect(400);
  });

  it("rechaza datos inválidos y comentarios sin respuesta citada", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await postLike(alice.id, {
      toUserId: "id-invalido",
      type: "LIKE",
    }).expect(400);

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "INVALID",
    }).expect(400);

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
      comment: "Comentario sin cita",
    }).expect(400);

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "PASS",
      answerId: randomUUID(),
    }).expect(400);

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
      answerId: randomUUID(),
      comment: "a".repeat(501),
    }).expect(400);
  });

  it("crea exactamente un match ante likes simultáneos", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const [first, second] = await Promise.all([
      postLike(alice.id, {
        toUserId: bob.id,
        type: "LIKE",
      }).expect(200),

      postLike(bob.id, {
        toUserId: alice.id,
        type: "LIKE",
      }).expect(200),
    ]);

    const userAId =
      alice.id < bob.id ? alice.id : bob.id;

    const userBId =
      alice.id < bob.id ? bob.id : alice.id;

    const matches = await prisma.match.findMany({
      where: { userAId, userBId },
    });

    expect(matches).toHaveLength(1);

    const reactions = await prisma.like.count({
      where: {
        fromUserId: { in: [alice.id, bob.id] },
        toUserId: { in: [alice.id, bob.id] },
        type: "LIKE",
      },
    });

    expect(reactions).toBe(2);

    const responses = [first.body, second.body];
    const matched = responses.filter(
      (response) => response.match === true,
    );

    expect(matched).toHaveLength(1);
    expect(matched[0]?.matchId).toBe(matches[0]?.id);
  });

  it("invalida la caché de Redis después de registrar un LIKE", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const key = feedCacheKey(alice.id);

    if (redis.status === "wait") {
      await redis.connect();
    }

    await redis.set(key, JSON.stringify([]), "EX", 300);

    expect(await redis.get(key)).not.toBeNull();

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(200);

    expect(await redis.get(key)).toBeNull();
  });

  it("lista matches con alias, último mensaje y mensajes no leídos", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");
    const carol = await createUser("Carol");

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(200);

    const res = await postLike(bob.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(200);

    const matchId = res.body.matchId as string;

    await prisma.message.createMany({
      data: [
        {
          matchId,
          senderId: alice.id,
          body: "Hola Bob",
          createdAt: new Date("2026-12-01T10:00:00Z"),
        },
        {
          matchId,
          senderId: bob.id,
          body: "Hola Alice",
          createdAt: new Date("2026-12-01T10:01:00Z"),
        },
        {
          matchId,
          senderId: bob.id,
          body: "Me gustó tu perfil",
          createdAt: new Date("2026-12-01T10:02:00Z"),
        },
      ],
    });

    const list = await getMatches(alice.id).expect(200);

    expect(list.body.matches).toHaveLength(1);

    expect(list.body.matches[0]).toMatchObject({
      matchId,
      userId: bob.id,
      alias: "Bob",
      unreadCount: 2,
      lastMessage: {
        senderId: bob.id,
        body: "Me gustó tu perfil",
      },
    });

    expect(list.body.matches[0]).not.toHaveProperty("email");
    expect(list.body.matches[0]).not.toHaveProperty("birthDate");

    const bobList = await getMatches(bob.id).expect(200);

    expect(bobList.body.matches).toHaveLength(1);
    expect(bobList.body.matches[0].unreadCount).toBe(1);

    const outsider = await getMatches(carol.id).expect(200);

    expect(outsider.body.matches).toEqual([]);
  });

  it("oculta matches cuando existe un bloqueo", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    await postLike(alice.id, {
      toUserId: bob.id,
      type: "LIKE",
    }).expect(200);

    await postLike(bob.id, {
      toUserId: alice.id,
      type: "LIKE",
    }).expect(200);

    await prisma.block.create({
      data: {
        blockerId: bob.id,
        blockedId: alice.id,
      },
    });

    const aliceList = await getMatches(alice.id).expect(200);
    const bobList = await getMatches(bob.id).expect(200);

    expect(aliceList.body.matches).toEqual([]);
    expect(bobList.body.matches).toEqual([]);
  });
});


  it("limita las reacciones a 60 solicitudes por hora por usuario", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob");

    const previousEnv = env.NODE_ENV;
    const aliceKey = `rl:likes:${alice.id}`;
    const bobKey = `rl:likes:${bob.id}`;

    try {
      env.NODE_ENV = "development";

      if (redis.status === "wait") {
        await redis.connect();
      }

      await redis.del(aliceKey, bobKey);

      // Simular 59 solicitudes realizadas durante la hora actual.
      await redis.set(aliceKey, "59", "EX", 3600);

      // La solicitud número 60 debe ser permitida.
      await postLike(alice.id, {
        toUserId: bob.id,
        type: "LIKE",
      }).expect(200);

      // La solicitud número 61 debe ser rechazada.
      const limited = await postLike(alice.id, {
        toUserId: bob.id,
        type: "LIKE",
      }).expect(429);

      expect(limited.body.error.code).toBe("RATE_LIMITED");

      // Otro usuario debe conservar su propia cuota.
      await postLike(bob.id, {
        toUserId: alice.id,
        type: "LIKE",
      }).expect(200);
    } finally {
      env.NODE_ENV = previousEnv;
      await redis.del(aliceKey, bobKey);
    }
  });
