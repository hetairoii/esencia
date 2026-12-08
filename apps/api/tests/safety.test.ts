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

const reportsPath = "/api/v1/reports";

function postReport(reporterId: string, body: Record<string, unknown>) {
  return request(app)
    .post(reportsPath)
    .set("Authorization", `Bearer ${signAccessToken(reporterId)}`)
    .send(body);
}

it("exige autenticación para registrar un reporte", async () => {
  await request(app)
    .post(reportsPath)
    .send({ userId: randomUUID(), reason: "spam" })
    .expect(401);
});

it("persiste el reporte con detalle opcional y sin detalle", async () => {
  const [alice, bob] = await Promise.all([createUser(), createUser()]);

  const withDetails = await postReport(alice, {
    userId: bob,
    reason: "Acoso",
    details: "Mensajes ofensivos repetidos",
  }).expect(201);

  const savedWithDetails = await prisma.report.findUnique({
    where: { id: withDetails.body.report.id },
    select: { reporterId: true, reportedId: true, reason: true, details: true },
  });
  expect(savedWithDetails).toEqual({
    reporterId: alice,
    reportedId: bob,
    reason: "Acoso",
    details: "Mensajes ofensivos repetidos",
  });

  const withoutDetails = await postReport(alice, {
    userId: bob,
    reason: "Perfil falso",
  }).expect(201);

  const savedWithoutDetails = await prisma.report.findUnique({
    where: { id: withoutDetails.body.report.id },
    select: { reporterId: true, reportedId: true, reason: true, details: true },
  });
  expect(savedWithoutDetails).toEqual({
    reporterId: alice,
    reportedId: bob,
    reason: "Perfil falso",
    details: null,
  });
});

it("rechaza reportes inválidos, autoreportes y usuarios inexistentes", async () => {
  const [alice, bob] = await Promise.all([createUser(), createUser()]);
  await postReport(alice, { userId: "no-es-un-uuid", reason: "spam" }).expect(400);
  await postReport(alice, { userId: bob, reason: "   " }).expect(400);
  await postReport(alice, { userId: alice, reason: "spam" }).expect(400);
  await postReport(alice, { userId: randomUUID(), reason: "spam" }).expect(404);
});

it("lista los usuarios bloqueados por el usuario autenticado", async () => {
  await request(app).get(path).expect(401);

  const [alice, bob, carol] = await Promise.all([createUser(), createUser(), createUser()]);
  await prisma.profile.create({
    data: {
      userId: bob,
      alias: "BobTest",
      gender: "M",
      city: "Caracas",
      lookingForGender: "ANY",
      relationshipType: "SERIOUS",
      bio: "Bio",
    },
  });

  await postBlock(alice, bob).expect(204);
  await postBlock(alice, carol).expect(204);

  const res = await request(app)
    .get(path)
    .set("Authorization", `Bearer ${signAccessToken(alice)}`)
    .expect(200);

  expect(res.body.blocks).toHaveLength(2);
  expect(res.body.blocks.map((b: { userId: string; alias: string }) => ({ userId: b.userId, alias: b.alias }))).toEqual([
    { userId: carol, alias: "Cuenta sin perfil" },
    { userId: bob, alias: "BobTest" },
  ]);
});