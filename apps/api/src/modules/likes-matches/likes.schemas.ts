
import { z } from "zod";

/**
 * Valida los datos necesarios para registrar un like o pass.
 */
export const createLikeSchema = z
  .object({
    toUserId: z.string().uuid(),
    type: z.enum(["LIKE", "PASS"]),
    answerId: z.string().uuid().optional(),
    comment: z.string().trim().min(1).max(500).optional(),
  })
  .superRefine((data, ctx) => {
    // Un PASS no puede incluir una respuesta citada
    // ni un comentario.
    if (data.type === "PASS" && data.answerId !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["answerId"],
        message: "Un PASS no puede citar una respuesta",
      });
    }

    if (data.type === "PASS" && data.comment !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["comment"],
        message: "Un PASS no puede incluir un comentario",
      });
    }

    // El comentario debe estar asociado a una respuesta.
    if (data.comment !== undefined && data.answerId === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["answerId"],
        message: "El comentario debe citar una respuesta",
      });
    }
  });

export type CreateLikeInput = z.infer<typeof createLikeSchema>;
