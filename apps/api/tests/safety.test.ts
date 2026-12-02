import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { signAccessToken } from "../src/modules/auth/tokens.js";
import { isBlocked } from "../src/modules/safety/safety.service.js";

const app = createApp();
const path = "/api/v1/blocks";

afterAll(() => prisma.$disconnect());

async function createUser() {
  const { id } = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "unused",
      birthDate: new Date("1998-05-20"),
    },
    select: { id: true },
  });
  return id;
}

function postBlock(blockerId: string, blockedId: string) {
  return request(app)
    .post(path)
    .set("Authorization", `Bearer ${signAccessToken(blockerId)}`)
    .send({ userId: blockedId });
}

function deleteBlock(blockerId: string, blockedId: string) {
  return request(app)
    .delete(`${path}/${blockedId}`)
    .set("Authorization", `Bearer ${signAccessToken(blockerId)}`);
}

it("exige autenticación para bloquear y desbloquear", async () => {
  const userId = randomUUID();
  await request(app).post(path).send({ userId }).expect(401);
  await request(app).delete(`${path}/${userId}`).expect(401);
});

it("crea un solo bloqueo ante solicitudes simultáneas y lo detecta en ambos sentidos", async () => {
  const [alice, bob, carol] = await Promise.all([createUser(), createUser(), createUser()]);
  expect(await isBlocked(alice, bob)).toBe(false);

  await Promise.all([postBlock(alice, bob).expect(204), postBlock(alice, bob).expect(204)]);

  expect(await prisma.block.count({ where: { blockerId: alice, blockedId: bob } })).toBe(1);
  expect(await isBlocked(alice, bob)).toBe(true);
  expect(await isBlocked(bob, alice)).toBe(true);
  expect(await isBlocked(alice, carol)).toBe(false);
});

it("desbloquea solo en la dirección solicitada y tolera repetir la operación", async () => {
  const [alice, bob] = await Promise.all([createUser(), createUser()]);
  await postBlock(alice, bob).expect(204);

  await deleteBlock(bob, alice).expect(204);
  expect(await isBlocked(alice, bob)).toBe(true);
  await postBlock(bob, alice).expect(204);

  await deleteBlock(alice, bob).expect(204);
  await deleteBlock(alice, bob).expect(204);
  expect(await prisma.block.findMany({
    where: { blockerId: { in: [alice, bob] }, blockedId: { in: [alice, bob] } },
    select: { blockerId: true, blockedId: true },
  })).toEqual([{ blockerId: bob, blockedId: alice }]);
  expect(await isBlocked(alice, bob)).toBe(true);

  await deleteBlock(bob, alice).expect(204);
  expect(await isBlocked(alice, bob)).toBe(false);
});

it("rechaza identificadores inválidos, autobloqueos y usuarios inexistentes", async () => {
  const alice = await createUser();
  await postBlock(alice, "no-es-un-uuid").expect(400);
  await deleteBlock(alice, "no-es-un-uuid").expect(400);
  await postBlock(alice, alice).expect(400);
  await postBlock(alice, randomUUID()).expect(404);
});
