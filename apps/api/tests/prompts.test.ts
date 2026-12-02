import { afterAll, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

afterAll(() => prisma.$disconnect());

it("lista solo las preguntas activas y expone únicamente su id y texto", async () => {
  const active = await prisma.prompt.create({ data: { text: "¿Qué te inspira?" } });
  const inactive = await prisma.prompt.create({ data: { text: "Pregunta retirada", isActive: false } });

  const response = await request(createApp()).get("/api/v1/prompts").expect(200);
  expect(response.body).toContainEqual({ id: active.id, text: active.text });
  expect(response.body).not.toContainEqual(expect.objectContaining({ id: inactive.id }));
});
