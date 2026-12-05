import { randomUUID } from "node:crypto";
import { Writable } from "node:stream";
import { afterAll, beforeEach, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createLogger } from "../src/lib/logger.js";
import { prisma } from "../src/lib/prisma.js";
import { signAccessToken } from "../src/modules/auth/tokens.js";

let capturedLogs: string[] = [];

const logStream = new Writable({
  write(chunk, _encoding, callback) {
    capturedLogs.push(chunk.toString());
    callback();
  },
});

const testLogger = createLogger(logStream);
testLogger.level = "info";

const app = createApp(undefined, testLogger);

beforeEach(() => {
  capturedLogs = [];
});

afterAll(() => prisma.$disconnect());

it("registra solo el guardado confirmado y omite el texto de las respuestas", async () => {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: "unused",
      birthDate: new Date("1998-05-20"),
      profile: { create: {
        alias: "Ana", city: "Caracas", gender: "mujer", lookingForGender: "todos",
        relationshipType: "amistad", bio: "Perfil de prueba",
      } },
    },
  });
  const prompt = await prisma.prompt.create({ data: { text: "Pregunta de prueba" } });
  const answer = "Respuesta privada para la prueba de logs";
  const save = (promptId: string) => request(app)
    .put("/api/v1/users/me/profile/answers")
    .set("Authorization", `Bearer ${signAccessToken(user.id)}`)
    .send({ answers: [{ promptId, answer }] });

  const saved = await save(prompt.id).expect(200);
  await save(randomUUID()).expect(400);

  const events = capturedLogs.map((line) => JSON.parse(line))
    .filter((entry) => entry.event === "profile.answers.saved");
  expect(events).toEqual([expect.objectContaining({
    userId: user.id, requestId: saved.headers["x-request-id"],
  })]);
  expect(capturedLogs.join("\n")).not.toContain(answer);
});

it("correlaciona requestId y deja userId en null en peticiones sin sesión", async () => {
  const customRequestId = `req-${randomUUID()}`;

  const res = await request(app)
    .get("/api/v1/health")
    .set("x-request-id", customRequestId)
    .expect(200);

  expect(res.headers["x-request-id"]).toBe(customRequestId);

  const parsed = capturedLogs.map((line) => JSON.parse(line) as Record<string, unknown>);
  const entry = parsed.find((log) => log.requestId === customRequestId);
  expect(entry).toBeDefined();
  expect(entry?.userId).toBeNull();
});

it("conserva método, ruta, estado y requestId sin registrar parámetros de consulta", async () => {
  const email = "contacto.privado@example.com";
  const marker = "valor-privado-de-prueba";
  const response = await request(app)
    .get("/api/v1/health")
    .query({ email, referencia: marker })
    .expect(200);

  const entries = capturedLogs.map((line) => JSON.parse(line));
  expect(entries).toContainEqual(expect.objectContaining({
    requestId: response.headers["x-request-id"],
    req: expect.objectContaining({ method: "GET", url: "/api/v1/health" }),
    res: expect.objectContaining({ statusCode: 200 }),
  }));
  const output = capturedLogs.join("\n");
  expect(output).not.toContain(email);
  expect(output).not.toContain(encodeURIComponent(email));
  expect(output).not.toContain(marker);
});

it("correlaciona bloqueos, desbloqueos y reportes completados sin exponer datos privados", async () => {
  const [reporter, reported] = await Promise.all([
    prisma.user.create({
      data: {
        email: `secreto-${randomUUID()}@example.com`,
        passwordHash: "unused",
        birthDate: new Date("1997-04-12"),
      },
      select: { id: true, email: true },
    }),
    prisma.user.create({
      data: {
        email: `destino-${randomUUID()}@example.com`,
        passwordHash: "unused",
        birthDate: new Date("1996-08-22"),
      },
      select: { id: true },
    }),
  ]);

  const token = signAccessToken(reporter.id);
  const sensitiveDetails = "Detalle privado del reporte que no debe salir en logs";
  const sensitiveReason = "Motivo privado confidencial";

  const auth = `Bearer ${token}`;
  const blocked = await request(app).post("/api/v1/blocks")
    .set("Authorization", auth).send({ userId: reported.id }).expect(204);
  const cleared = await request(app).delete(`/api/v1/blocks/${reported.id}`)
    .set("Authorization", auth).expect(204);
  await request(app).post("/api/v1/blocks")
    .set("Authorization", auth).send({ userId: reporter.id }).expect(400);
  await request(app).delete("/api/v1/blocks/invalid").set("Authorization", auth).expect(400);
  await request(app).post("/api/v1/reports")
    .set("Authorization", auth).send({ userId: reporter.id, reason: sensitiveReason }).expect(400);

  const res = await request(app)
    .post("/api/v1/reports")
    .set("Authorization", `Bearer ${token}`)
    .set("Cookie", "refresh_token=cookie-super-secreta")
    .set("X-Forwarded-For", "203.0.113.42")
    .send({
      userId: reported.id,
      reason: sensitiveReason,
      details: sensitiveDetails,
      email: reporter.email,
      password: "PasswordSuperSecreta123!",
    })
    .expect(201);

  const requestId = res.headers["x-request-id"];
  expect(typeof requestId).toBe("string");
  expect(requestId.length).toBeGreaterThan(0);

  const rawOutput = capturedLogs.join("\n");
  expect(rawOutput).not.toContain(reporter.email);
  expect(rawOutput).not.toContain("203.0.113.42");
  expect(rawOutput).not.toContain("PasswordSuperSecreta123!");
  expect(rawOutput).not.toContain(token);
  expect(rawOutput).not.toContain("cookie-super-secreta");
  expect(rawOutput).not.toContain(sensitiveDetails);
  expect(rawOutput).not.toContain(sensitiveReason);

  const parsed = capturedLogs.map((line) => JSON.parse(line) as Record<string, unknown>);
  const events = parsed.filter((log) => typeof log.event === "string" && log.event.startsWith("safety."));
  expect(events).toEqual([
    expect.objectContaining({ event: "safety.block.applied", userId: reporter.id, requestId: blocked.headers["x-request-id"] }),
    expect.objectContaining({ event: "safety.block.cleared", userId: reporter.id, requestId: cleared.headers["x-request-id"] }),
    expect.objectContaining({ event: "safety.report.created", userId: reporter.id, requestId }),
  ]);
});
