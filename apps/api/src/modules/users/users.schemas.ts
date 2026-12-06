import { z } from "zod";

export const MIN_DISCOVERABLE_BIO_LENGTH = 300;
export const MIN_DISCOVERABLE_ANSWERS = 3;

export const upsertProfileSchema = z.object({
  alias: z.string().trim().min(2, "El alias debe tener al menos 2 caracteres").max(50),
  city: z.string().trim().min(2, "La ciudad es obligatoria").max(100),
  gender: z.string().trim().min(1, "El género es obligatorio").max(50),
  lookingForGender: z.string().trim().min(1, "Indica qué género buscas").max(50),
  relationshipType: z.string().trim().min(1, "Indica qué tipo de relación buscas").max(100),
  bio: z.string().trim().max(2000, "La biografía no puede superar los 2000 caracteres"),
  interestIds: z
    .array(z.string().uuid("Cada interés debe ser un UUID válido"))
    .max(10, "Puedes seleccionar como máximo 10 intereses")
    .optional(),
});

export const upsertPreferencesSchema = z
  .object({
    minAge: z.number().int().min(18, "La edad mínima es 18").max(120),
    maxAge: z.number().int().min(18, "La edad mínima es 18").max(120),
    city: z.string().trim().min(2, "La ciudad es obligatoria").max(100),
    lookingForGender: z.string().trim().min(1, "Indica qué género buscas").max(50),
  })
  .refine((data) => data.maxAge >= data.minAge, {
    message: "La edad máxima debe ser mayor o igual a la mínima",
    path: ["maxAge"],
  });

export type UpsertProfileInput = z.infer<typeof upsertProfileSchema>;
export type UpsertPreferencesInput = z.infer<typeof upsertPreferencesSchema>;