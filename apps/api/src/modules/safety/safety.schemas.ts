import { z } from "zod";

export const blockUserSchema = z.object({
  userId: z.string().uuid("El identificador de usuario debe ser un UUID válido"),
});

export type BlockUserInput = z.infer<typeof blockUserSchema>;
