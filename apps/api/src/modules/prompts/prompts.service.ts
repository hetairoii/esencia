import { prisma } from "../../lib/prisma.js";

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

/** Lista el catálogo completo de intereses disponibles. */
export async function listInterests(): Promise<InterestItem[]> {
  return prisma.interest.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}