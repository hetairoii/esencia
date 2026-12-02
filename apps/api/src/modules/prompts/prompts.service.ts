import type { Prisma } from "@prisma/client";
import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { recomputeDiscoverable } from "../users/users.service.js";
import type { ProfileAnswersInput } from "./prompts.schemas.js";

export interface PromptItem {
  id: string;
  text: string;
}

export interface InterestItem {
  id: string;
  name: string;
}

/** Lista los prompts activos disponibles para responder en el perfil. */
export async function listActivePrompts(): Promise<PromptItem[]> {
  return prisma.prompt.findMany({
    where: { isActive: true },
    select: { id: true, text: true },
    orderBy: { text: "asc" },
  });
}

/** Comprueba el catálogo antes de reemplazar las respuestas del perfil. */
export async function validateActivePrompts(
  answers: ProfileAnswersInput["answers"],
  db: Pick<Prisma.TransactionClient, "prompt"> = prisma,
): Promise<void> {
  if (answers.length === 0) return;

  const activePrompts = await db.prompt.findMany({
    where: { id: { in: answers.map(({ promptId }) => promptId) }, isActive: true },
    select: { id: true },
  });
  const activeIds = new Set(activePrompts.map(({ id }) => id));
  const details = answers.flatMap(({ promptId }, index) =>
    activeIds.has(promptId)
      ? []
      : [{ field: `answers.${index}.promptId`, issue: "La pregunta no existe o no está activa" }],
  );

  if (details.length > 0) {
    throw badRequest("Hay preguntas que no están disponibles", details);
  }
}

export async function replaceProfileAnswers(userId: string, input: ProfileAnswersInput) {
  return prisma.$transaction(async (tx) => {
    await validateActivePrompts(input.answers, tx);

    // Actualizar el perfil serializa dos reemplazos simultáneos del mismo usuario.
    const updated = await tx.profile.updateMany({
      where: { userId },
      data: { updatedAt: new Date() },
    });
    if (updated.count === 0) throw notFound("Perfil no encontrado");

    const profile = await tx.profile.findUniqueOrThrow({
      where: { userId },
      select: { id: true },
    });
    const profileId = profile.id;

    await tx.profileAnswer.deleteMany({
      where: {
        profileId,
        ...(input.answers.length > 0
          ? { promptId: { notIn: input.answers.map(({ promptId }) => promptId) } }
          : {}),
      },
    });

    const answers = [];
    for (const { promptId, answer } of input.answers) {
      const saved = await tx.profileAnswer.upsert({
        where: { profileId_promptId: { profileId, promptId } },
        create: { profileId, promptId, answer },
        update: { answer },
        select: {
          id: true,
          promptId: true,
          answer: true,
          createdAt: true,
          prompt: { select: { text: true } },
        },
      });
      const { prompt, ...fields } = saved;
      answers.push({ ...fields, promptText: prompt.text });
    }

    return { answers, isDiscoverable: await recomputeDiscoverable(userId, tx) };
  });
}

/** Lista el catálogo completo de intereses disponibles. */
export async function listInterests(): Promise<InterestItem[]> {
  return prisma.interest.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
