Hola Matías, te comparto el resumen de avance de mis 4 fases en `apps/api` (ya todo probado y documentado):

1. Módulo `users` y baja de cuenta (Fases 1 y 3):
- Endpoints listos: `GET /api/v1/users/me`, `PUT /api/v1/users/me/profile`, `PUT /api/v1/users/me/preferences`, `GET /api/v1/interests` y `DELETE /api/v1/users/me` (baja lógica y anonimización: marca `deletedAt`, reemplaza correo por `deleted+<userId>@deleted.invalid`, elimina `Profile` en cascada, revoca `RefreshToken` activos e invalida `feed:{userId}`).
- Exportada `recomputeDiscoverable(userId)` (requiere `bio >= 300`, `>= 3` respuestas y preferencias creadas).
- Pruebas en `apps/api/tests/users.test.ts` (11/11 pasando) y `modules/users/README.md` actualizado.

2. Módulo `discovery`, caché Redis, Sentry y Docker (Fases 2 y 3):
- Implementado `GET /api/v1/discovery/feed?limit=10` con compatibilidad mutua, exclusión de likes, matches y bloqueos bidireccionales, integrado con tu helper `getOrLoadFeed` en Redis (TTL 5 min).
- Integrado `@sentry/node` en `src/lib/sentry.ts` y `src/app.ts` usando `env.SENTRY_DSN` para capturar errores 500.
- Documentada la imagen Docker (etapas, capas, puerto `8080`, healthcheck y variables) en `apps/api/README.md`.

3. Historial de mensajes en `chat` (Fase 3):
- Implementado `GET /api/v1/matches/:matchId/messages?cursor=&limit=` verificando pertenencia al match, complementando tu `POST .../read` y Socket.IO.
- Pruebas en `apps/api/tests/chat.test.ts` (8/8 pasando) y `modules/chat/README.md` actualizado.

4. Análisis de rendimiento e índices para coordinar migración (Fase 4):
- Revisé el plan de ejecución (`EXPLAIN ANALYZE`) de `discovery` y documenté los hallazgos junto con la guía de `pg_dump` / `pg_restore` sobre Supabase en `docs/operacion-base-datos.md`.
- Cuando puedas, coordinamos la migración Prisma para agregar estos índices secundarios y evitar `Seq Scan` al crecer la tabla:
  • `Like`: `@@index([toUserId, type])`
  • `Match`: `@@index([userBId])`
  • `Block`: `@@index([blockedId])`
  • `RefreshToken`: `@@index([userId, revokedAt])`
  • Índices parciales/funcionales en SQL custom:
    - `profiles (LOWER(city), LOWER(gender), "updatedAt" DESC) WHERE "isDiscoverable" = true`
    - `users ("birthDate") WHERE "deletedAt" IS NULL`
    - `preferences (LOWER(city), "minAge", "maxAge")`