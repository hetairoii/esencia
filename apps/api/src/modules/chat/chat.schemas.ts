import { z } from "zod";

export const matchParamsSchema = z.object({
  matchId: z.string().uuid("El identificador del match debe ser un UUID válido"),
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

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ReadMessagesInput = z.infer<typeof readMessagesSchema>;
