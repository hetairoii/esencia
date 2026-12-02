import type { Prisma } from "@prisma/client";
import { badRequest } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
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

/** Lista el catálogo completo de intereses disponibles. */
export async function listInterests(): Promise<InterestItem[]> {
  return prisma.interest.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
