
# Módulo `likes-matches`

## Responsabilidad

Registrar reacciones LIKE y PASS, detectar likes recíprocos,
crear matches de forma atómica y listar los matches del usuario
autenticado.

## Endpoints

Todas las rutas requieren autenticación mediante JWT.

### POST /api/v1/likes

Registra una reacción hacia otro usuario.

Cuerpo de la solicitud:

- `toUserId`: UUID del destinatario.
- `type`: LIKE o PASS.
- `answerId`: UUID opcional de una respuesta citada.
- `comment`: comentario opcional de hasta 500 caracteres,
  asociado a una respuesta citada.

Respuestas exitosas (HTTP 200):

- Sin match: `{ "match": false }`
- Con match: `{ "match": true, "matchId": "uuid" }`

### GET /api/v1/matches

Devuelve un objeto con el arreglo `matches`.

Cada match contiene:

- `matchId`: identificador del match.
- `userId`: identificador de la otra persona.
- `alias`: alias de la otra persona.
- `createdAt`: fecha de creación del match.
- `lastMessage`: último mensaje o null.
- `unreadCount`: cantidad de mensajes recibidos no leídos.

Se excluyen usuarios bloqueados, cuentas eliminadas y
usuarios sin perfil.

## Validaciones y seguridad

- Autenticación obligatoria mediante requireAuth.
- Validación del cuerpo de la solicitud mediante Zod.
- No se permiten reacciones al propio usuario.
- No se permiten reacciones duplicadas.
- Se verifican bloqueos en ambas direcciones.
- La respuesta citada debe pertenecer al destinatario.
- Un PASS no genera matches ni admite citas o comentarios.
- Límite de 60 solicitudes por hora por usuario mediante
  likesLimiter y Redis, con degradación controlada.

## Códigos HTTP

| Código | Descripción |
|--------|-------------|
| 200 | Operación exitosa |
| 400 | Datos inválidos o reacción al propio usuario |
| 401 | Usuario no autenticado |
| 404 | Destinatario inexistente, eliminado o bloqueado |
| 409 | Reacción duplicada o conflicto de concurrencia |
| 429 | Límite de solicitudes alcanzado |

## Atomicidad y concurrencia

El registro de la reacción y la detección del match se
realizan dentro de una transacción de Prisma con aislamiento
Serializable.

Los conflictos de concurrencia P2034 se reintentan hasta
un máximo de cinco intentos.

Los identificadores de los participantes se ordenan antes
de crear el match para garantizar una representación única
de la pareja.

La restricción de unicidad de PostgreSQL evita duplicados.

## Caché y escalabilidad

Después de confirmar una reacción se invalida la caché
del feed del usuario mediante invalidateFeedCache.

Si se genera un match, también se invalida la caché de
la otra persona.

El módulo reutiliza la infraestructura compartida de Redis
para caché y rate limiting.

## Pruebas automatizadas

Archivo: `apps/api/tests/likes.test.ts`.

Se incluyen 16 pruebas de integración que verifican:

- Autenticación.
- Registro de LIKE y PASS.
- Detección de likes recíprocos.
- Reacciones duplicadas.
- Validaciones de usuarios y datos.
- Bloqueos bidireccionales.
- Citas y comentarios.
- Condición de carrera entre likes simultáneos.
- Invalidación de caché.
- Listado de matches y mensajes no leídos.
- Rate limiting individual por usuario.

Ejecutar desde apps/api:

    npm test -- tests/likes.test.ts

## Integración pendiente

Coordinar con los responsables de chat y frontend el
mecanismo de notificación de nuevos matches a ambos usuarios.

## Referencias

- Plan de desarrollo del equipo, sección 8.4.
- Definición del MVP de Esencia.
- DIA-11: secuencia like-match.
