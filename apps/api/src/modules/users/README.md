# Módulo `users`

**Responsabilidad:** gestión de la cuenta y del perfil propio (crear y editar el perfil sin fotografías, intereses, preferencias de descubrimiento y eliminación/anonimización de cuenta) y cálculo de visibilidad (`isDiscoverable`).

**Implementación:** Sprint 1 (perfil, preferencias e intereses) y Sprint 4 (eliminación de cuenta); ver [`docs/07-plan-trabajo.md`](../../../../../docs/07-plan-trabajo.md).

**Referencias:** [`docs/04-api.md`](../../../../../docs/04-api.md#4-perfil-y-preferencias-users--cu-04-cu-05-cu-06-cu-13) · [DIA-09](../../../../../docs/diagramas/DIA-09-secuencia-perfil.md)

## Endpoints HTTP

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/users/me` | Sí (`requireAuth`) | Devuelve los datos de la cuenta activa (`id`, `email`, `birthDate`, `createdAt`), su `profile` (con intereses y respuestas) y sus `preference`. Nunca expone `passwordHash`. |
| `PUT` | `/api/v1/users/me/profile` | Sí (`requireAuth`) | Crea o actualiza el perfil (`alias`, `city`, `gender`, `lookingForGender`, `relationshipType`, `bio` e `interestIds` opcionales), recalcula `isDiscoverable` e invalida la caché `feed:{userId}`. |
| `PUT` | `/api/v1/users/me/preferences` | Sí (`requireAuth`) | Crea o actualiza las preferencias de búsqueda (`minAge >= 18`, `maxAge >= minAge`, `city`, `lookingForGender`), recalcula `isDiscoverable` e invalida la caché `feed:{userId}`. |
| `DELETE` | `/api/v1/users/me` | Sí (`requireAuth`) | Baja lógica y anonimización (`204`): marca `deletedAt`, reemplaza `email` por `deleted+<userId>@deleted.invalid`, elimina el `Profile` en cascada, revoca todos los `RefreshToken` activos e invalida `feed:{userId}`. |
| `GET` | `/api/v1/interests` | No | Lista el catálogo completo de intereses ordenado alfabéticamente (`{ interests }`). |

## Regla de descubribilidad (`recomputeDiscoverable`)

La función exportada `recomputeDiscoverable(userId, db?)` evalúa de forma transaccional si el usuario cumple simultáneamente las tres condiciones para aparecer en el feed de descubrimiento:

1. **Biografía extensa:** `bio.trim().length >= 300` caracteres (`MIN_DISCOVERABLE_BIO_LENGTH`).
2. **Respuestas activas:** al menos `3` respuestas no vacías en `profile_answers` (`MIN_DISCOVERABLE_ANSWERS`).
3. **Preferencias configuradas:** existe un registro en `preferences` para el usuario.

Se invoca automáticamente al actualizar perfil o preferencias, y desde el módulo `prompts` al guardar respuestas.