import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { signAccessToken } from "../src/modules/auth/tokens.js";

const app = createApp();
const path = "/api/v1/users/me/profile/answers";

afterAll(() => prisma.$disconnect());

it("exige autenticación para reemplazar respuestas", async () => {
  await request(app).put(path).send({ answers: [] }).expect(401);
});

it("devuelve 404 si el usuario autenticado todavía no tiene un perfil", async () => {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "unused",
      birthDate: new Date("1998-05-20"),
    },
  });

  const response = await request(app)
    .put(path)
    .set("Authorization", `Bearer ${signAccessToken(user.id)}`)
    .send({ answers: [] })
    .expect(404);
  expect(response.body.error.code).toBe("NOT_FOUND");
});

it("reemplaza solo las respuestas del perfil autenticado y recalcula su visibilidad", async () => {
  const createUserWithProfile = () => prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "unused",
      birthDate: new Date("1998-05-20"),
      profile: {
        create: {
          alias: "Ana",
          city: "Caracas",
          gender: "mujer",
          lookingForGender: "todos",
          relationshipType: "relacion_seria",
          bio: "Me interesa conocer personas a través de sus historias. ".repeat(6),
        },
      },
      preference: {
        create: { minAge: 18, maxAge: 50, city: "Caracas", lookingForGender: "todos" },
      },
    },
    include: { profile: true },
  });
  const user = await createUserWithProfile();
  const other = await createUserWithProfile();
  const prompts = await Promise.all(
    ["Libros", "Música", "Viajes"].map((text) => prisma.prompt.create({ data: { text } })),
  );
  const otherAnswer = await prisma.profileAnswer.create({
    data: { profileId: other.profile!.id, promptId: prompts[0].id, answer: "Otro perfil" },
  });
  const answers = prompts.map(({ id, text }) => ({ promptId: id, answer: `Me gusta: ${text}` }));
  const putAnswers = (input: typeof answers) => request(app)
    .put(path)
    .set("Authorization", `Bearer ${signAccessToken(user.id)}`)
    .send({ answers: input });

  const two = await putAnswers(answers.slice(0, 2)).expect(200);
  expect(two.body.isDiscoverable).toBe(false);
  const three = await putAnswers(answers).expect(200);
  expect(three.body.isDiscoverable).toBe(true);
  expect(three.body.answers).toMatchObject(answers);
  expect(three.body.answers[0].id).toBe(two.body.answers[0].id);

  const readStoredAnswers = () => prisma.profileAnswer.findMany({
    where: { profileId: user.profile!.id },
    orderBy: { id: "asc" },
  });
  const storedBeforeInvalidRequest = await readStoredAnswers();
  const invalid = await putAnswers([{ promptId: randomUUID(), answer: "No disponible" }]).expect(400);
  expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  expect(await readStoredAnswers()).toEqual(storedBeforeInvalidRequest);

  const reduced = await putAnswers(answers.slice(0, 2)).expect(200);
  expect(reduced.body.isDiscoverable).toBe(false);
  expect(reduced.body.answers).toMatchObject(answers.slice(0, 2));
  expect(await prisma.profileAnswer.count({ where: { profileId: user.profile!.id } })).toBe(2);
  expect(await prisma.profile.findUniqueOrThrow({ where: { userId: user.id } }))
    .toHaveProperty("isDiscoverable", false);

  const cleared = await putAnswers([]).expect(200);
  expect(cleared.body).toEqual({ answers: [], isDiscoverable: false });
  expect(await readStoredAnswers()).toEqual([]);
  expect(await prisma.profileAnswer.findUnique({ where: { id: otherAnswer.id } })).toEqual(otherAnswer);
});
