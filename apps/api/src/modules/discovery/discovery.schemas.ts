import { z } from "zod";

export const DEFAULT_DISCOVERY_LIMIT = 20;
export const MAX_DISCOVERY_LIMIT = 50;

export const discoveryQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("El límite debe ser un número entero")
    .min(1, "El límite mínimo es 1")
    .max(MAX_DISCOVERY_LIMIT, `El límite máximo es ${MAX_DISCOVERY_LIMIT}`)
    .default(DEFAULT_DISCOVERY_LIMIT),
});

export type DiscoveryQueryInput = z.infer<typeof discoveryQuerySchema>;