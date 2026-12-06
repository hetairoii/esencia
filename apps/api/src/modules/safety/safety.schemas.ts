import { z } from "zod";

export const blockUserSchema = z.object({
  userId: z.string().uuid("El identificador de usuario debe ser un UUID válido"),
});

export type BlockUserInput = z.infer<typeof blockUserSchema>;

export const createReportSchema = z.object({
  userId: z.string().uuid("El identificador de usuario debe ser un UUID válido"),
  reason: z.string().trim().min(1, "El motivo es obligatorio").max(100, "El motivo es demasiado largo"),
  details: z.string().trim().max(1000, "El detalle no puede superar los 1000 caracteres").optional(),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;