import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { profileAnswersSchema } from "../src/modules/prompts/prompts.schemas.js";
import { validateActivePrompts } from "../src/modules/prompts/prompts.service.js";

afterAll(() => prisma.$disconnect());

it("lista solo las preguntas activas y expone únicamente su id y texto", async () => {
  const active = await prisma.prompt.create({ data: { text: "¿Qué te inspira?" } });
  const inactive = await prisma.prompt.create({ data: { text: "Pregunta retirada", isActive: false } });

  const response = await request(createApp()).get("/api/v1/prompts").expect(200);
  expect(response.body).toContainEqual({ id: active.id, text: active.text });
  expect(response.body).not.toContainEqual(expect.objectContaining({ id: inactive.id }));
});

describe("validación de respuestas del perfil", () => {
  it("admite una lista vacía y recorta el texto de hasta cinco respuestas", () => {
    expect(profileAnswersSchema.parse({ answers: [] })).toEqual({ answers: [] });

    const answers = Array.from({ length: 5 }, () => ({
      promptId: randomUUID(),
      answer: "  Me inspira la música.  ",
    }));
    expect(profileAnswersSchema.parse({ answers })).toEqual({
      answers: answers.map((answer) => ({ ...answer, answer: "Me inspira la música." })),
    });
  });

  it.each(["", " \t\n"])("rechaza la respuesta vacía %j", (answer) => {
    expect(profileAnswersSchema.safeParse({
      answers: [{ promptId: randomUUID(), answer }],
    }).success).toBe(false);
  });

  it("rechaza más de cinco respuestas", () => {
    const answers = Array.from({ length: 6 }, () => ({
      promptId: randomUUID(),
      answer: "Una respuesta",
    }));
    expect(profileAnswersSchema.safeParse({ answers }).success).toBe(false);
  });

  it("identifica la segunda aparición de una pregunta repetida", () => {
    const answer = { promptId: randomUUID(), answer: "Una respuesta" };
    const result = profileAnswersSchema.safeParse({ answers: [answer, answer] });

    expect(result).toMatchObject({
      success: false,
      error: { issues: [expect.objectContaining({ path: ["answers", 1, "promptId"] })] },
    });
  });

  it("acepta preguntas activas y señala las inactivas e inexistentes", async () => {
    const active = await prisma.prompt.create({ data: { text: "Pregunta disponible" } });
    const inactive = await prisma.prompt.create({
      data: { text: "Pregunta desactivada", isActive: false },
    });
    const valid = { promptId: active.id, answer: "Una respuesta" };

    await expect(validateActivePrompts([valid])).resolves.toBeUndefined();
    await expect(validateActivePrompts([
      valid,
      { promptId: inactive.id, answer: "Una respuesta" },
      { promptId: randomUUID(), answer: "Otra respuesta" },
    ])).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      details: [
        expect.objectContaining({ field: "answers.1.promptId" }),
        expect.objectContaining({ field: "answers.2.promptId" }),
      ],
    });
  });
});
