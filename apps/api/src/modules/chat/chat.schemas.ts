import { z } from "zod";

export const DEFAULT_MESSAGES_LIMIT = 30;
export const MAX_MESSAGES_LIMIT = 100;

export const matchParamsSchema = z.object({
  matchId: z.string().uuid("El identificador del match debe ser un UUID válido"),
});

export const listMessagesQuerySchema = z.object({
  cursor: z.string().uuid("El cursor debe ser un UUID válido").optional(),
  limit: z.coerce
    .number()
    .int("El límite debe ser un número entero")
    .min(1, "El límite mínimo es 1")
    .max(MAX_MESSAGES_LIMIT, `El límite máximo es ${MAX_MESSAGES_LIMIT}`)
    .default(DEFAULT_MESSAGES_LIMIT),
});

export const sendMessageSchema = z.object({
  matchId: z.string().uuid("El identificador del match debe ser un UUID válido"),
  body: z
    .string()
    .trim()
    .min(1, "El mensaje no puede estar vacío")
    .max(2000, "El mensaje no puede superar los 2000 caracteres"),
});

export const readMessagesSchema = z.object({
  matchId: z.string().uuid("El identificador del match debe ser un UUID válido"),
});

export type ListMessagesQueryInput = z.infer<typeof listMessagesQuerySchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ReadMessagesInput = z.infer<typeof readMessagesSchema>;