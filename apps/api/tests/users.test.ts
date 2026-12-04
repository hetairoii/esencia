import { beforeEach, afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { recomputeDiscoverable } from "../src/modules/users/users.service.js";

const app: Express = createApp();

const longBio =
  "Me apasiona conversar sin prisa sobre libros, cine independiente y arquitectura urbana. " +
  "Disfruto cocinar desde cero los domingos, caminar por parques arbolados con buen café " +
  "y escuchar discos completos de principio a fin. Busco conexiones genuinas basadas en curiosidad, " +
  "empatía, sentido del humor y ganas reales de compartir tiempo de calidad.";

const baseProfile = {
  alias: "Ana",
  city: "Caracas",
  gender: "mujer",
  lookingForGender: "todos",
  relationshipType: "relacion_seria",
  bio: longBio,
};

const basePreferences = {
  minAge: 24,
  maxAge: 35,
  city: "Caracas",
  lookingForGender: "todos",
};

async function registerUser(email = "ana@example.com") {
  const res = await request(app).post("/api/v1/auth/register").send({
    email,
    password: "clave1234",
    birthDate: "1998-05-20",
  });
  return {
    token: res.body.accessToken as string,
    userId: res.body.user.id as string,
  };
}

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "users", "interests", "prompts" CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/v1/users/me", () => {
  it("rechaza solicitudes sin token con 401", async () => {
    const res = await request(app).get("/api/v1/users/me");
    expect(res.status).toBe(401);
  });

  it("devuelve los datos del usuario sin passwordHash y con profile/preference en null inicialmente", async () => {
    const { token, userId } = await registerUser();

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(userId);
    expect(res.body.email).toBe("ana@example.com");
    expect(res.body).not.toHaveProperty("passwordHash");
    expect(res.body.profile).toBeNull();
    expect(res.body.preference).toBeNull();
  });
});

describe("PUT /api/v1/users/me/profile", () => {
  it("crea y actualiza el perfil junto con sus intereses", async () => {
    const { token } = await registerUser();
    const [cine, lectura, musica] = await Promise.all([
      prisma.interest.create({ data: { name: "Cine" } }),
      prisma.interest.create({ data: { name: "Lectura" } }),
      prisma.interest.create({ data: { name: "Música" } }),
    ]);

    const createRes = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...baseProfile, interestIds: [cine.id, lectura.id] });

    expect(createRes.status).toBe(200);
    expect(createRes.body.profile.alias).toBe("Ana");
    expect(createRes.body.profile.isDiscoverable).toBe(false);
    expect(createRes.body.profile.interests.map((i: { name: string }) => i.name)).toEqual([
      "Cine",
      "Lectura",
    ]);

    // Actualización reemplaza los intereses y campos del perfil
    const updateRes = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...baseProfile, alias: "Anita", interestIds: [musica.id] });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.profile.alias).toBe("Anita");
    expect(updateRes.body.profile.interests.map((i: { name: string }) => i.name)).toEqual([
      "Música",
    ]);
  });

  it("rechaza intereses inexistentes con 400", async () => {
    const { token } = await registerUser();

    const res = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...baseProfile,
        interestIds: ["00000000-0000-4000-8000-000000000000"],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rechaza un payload incompleto con 400", async () => {
    const { token } = await registerUser();

    const res = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ alias: "A" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("PUT /api/v1/users/me/preferences", () => {
  it("crea y actualiza las preferencias del usuario", async () => {
    const { token } = await registerUser();

    const res = await request(app)
      .put("/api/v1/users/me/preferences")
      .set("Authorization", `Bearer ${token}`)
      .send(basePreferences);

    expect(res.status).toBe(200);
    expect(res.body.preference.minAge).toBe(24);
    expect(res.body.preference.maxAge).toBe(35);
    expect(res.body.isDiscoverable).toBe(false);

    const meRes = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meRes.body.preference.city).toBe("Caracas");
  });

  it("rechaza minAge < 18 o maxAge < minAge con 400", async () => {
    const { token } = await registerUser();

    const underage = await request(app)
      .put("/api/v1/users/me/preferences")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...basePreferences, minAge: 16 });
    expect(underage.status).toBe(400);

    const inverted = await request(app)
      .put("/api/v1/users/me/preferences")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...basePreferences, minAge: 35, maxAge: 25 });
    expect(inverted.status).toBe(400);
    expect(inverted.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("recomputeDiscoverable", () => {
  it("solo activa isDiscoverable cuando hay bio >= 300 chars, >= 3 respuestas y preferencias", async () => {
    const { token, userId } = await registerUser();

    // 1. Perfil con bio >= 300, sin respuestas ni preferencias -> false
    const profRes = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send(baseProfile);
    const profileId = profRes.body.profile.id as string;
    expect(profRes.body.profile.isDiscoverable).toBe(false);

    // 2. Agregamos 3 prompts y 3 respuestas, pero aún sin preferencias -> false
    const prompts = await Promise.all([
      prisma.prompt.create({ data: { text: "Un libro que te marcó" } }),
      prisma.prompt.create({ data: { text: "Tu domingo ideal" } }),
      prisma.prompt.create({ data: { text: "Algo que te apasiona" } }),
    ]);

    await prisma.profileAnswer.createMany({
      data: prompts.map((p, idx) => ({
        profileId,
        promptId: p.id,
        answer: `Respuesta genuina número ${idx + 1}`,
      })),
    });

    expect(await recomputeDiscoverable(userId)).toBe(false);

    // 3. Guardamos preferencias -> ahora cumple las 3 condiciones -> true
    const prefRes = await request(app)
      .put("/api/v1/users/me/preferences")
      .set("Authorization", `Bearer ${token}`)
      .send(basePreferences);
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.isDiscoverable).toBe(true);

    // 4. Si luego acorta su bio por debajo de 300 chars -> vuelve a false
    const shortRes = await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...baseProfile, bio: "Bio demasiado corta" });
    expect(shortRes.status).toBe(200);
    expect(shortRes.body.profile.isDiscoverable).toBe(false);
  });
});

describe("GET /api/v1/interests", () => {
  it("lista el catálogo de intereses ordenado alfabéticamente", async () => {
    await prisma.interest.createMany({
      data: [{ name: "Viajes" }, { name: "Café" }, { name: "Música" }],
    });

    const res = await request(app).get("/api/v1/interests");
    expect(res.status).toBe(200);
    expect(res.body.interests.map((i: { name: string }) => i.name)).toEqual([
      "Café",
      "Música",
      "Viajes",
    ]);
  });
});

describe("DELETE /api/v1/users/me", () => {
  it("rechaza solicitudes sin token con 401", async () => {
    await request(app).delete("/api/v1/users/me").expect(401);
  });

  it("anonimiza email, marca deletedAt, borra el perfil, revoca refresh tokens e impide login", async () => {
    const { token, userId } = await registerUser("borrar@example.com");

    await request(app)
      .put("/api/v1/users/me/profile")
      .set("Authorization", `Bearer ${token}`)
      .send(baseProfile)
      .expect(200);

    await request(app)
      .delete("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(204);

    const deletedUser = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true, refreshTokens: true },
    });
    expect(deletedUser.deletedAt).not.toBeNull();
    expect(deletedUser.email).toBe(`deleted+${userId}@deleted.invalid`);
    expect(deletedUser.profile).toBeNull();
    expect(deletedUser.refreshTokens.every((rt) => rt.revokedAt !== null)).toBe(true);

    // Ya no puede consultar su cuenta, volver a eliminarla ni iniciar sesión
    await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    await request(app)
      .delete("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "borrar@example.com", password: "clave1234" })
      .expect(401);
  });
});