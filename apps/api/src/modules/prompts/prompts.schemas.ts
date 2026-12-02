import { z } from "zod";

export const profileAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        promptId: z.string().uuid("Cada pregunta debe tener un UUID válido"),
        answer: z.string().trim().min(1, "La respuesta no puede estar vacía"),
      }),
    )
    .max(5, "Puedes guardar como máximo cinco respuestas")
    .superRefine((answers, ctx) => {
      const seen = new Set<string>();

      answers.forEach(({ promptId }, index) => {
        if (seen.has(promptId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "promptId"],
            message: "No puedes responder la misma pregunta más de una vez",
          });
        }
        seen.add(promptId);
      });
    }),
});

export type ProfileAnswersInput = z.infer<typeof profileAnswersSchema>;
