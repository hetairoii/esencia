# Módulo `chat`

**Responsabilidad:** mensajería en tiempo real mediante Socket.IO (namespace `/chat`), historial paginado de mensajes por cursor y marcado de mensajes como leídos. Utiliza `@socket.io/redis-adapter` sobre Redis (Upstash) para sincronizar eventos entre réplicas del backend, con degradación automática a instancia única si Redis no está disponible.

**Implementado (Fase 3):** Socket.IO `/chat` + adaptador Redis + `GET /api/v1/matches/:matchId/messages` + `POST /api/v1/matches/:matchId/messages/read`.

**Referencias:** [`docs/04-api.md`](../../../../../docs/04-api.md#8-chat-chat--cu-10) · [DIA-12](../../../../../docs/diagramas/DIA-12-secuencia-mensaje.md) · [ADR-0005](../../../../../docs/adr/0005-socket-io-tiempo-real.md)

## Handshake WebSocket

Conexión desde el cliente:

```ts
import { io } from "socket.io-client";

const socket = io(`${wsBaseUrl}/chat`, {
  auth: { token: accessToken },
});
```

- Acepta el JWT en `socket.handshake.auth.token` (recomendado) o en la cabecera `Authorization: Bearer <token>`.
- Valida firma, expiración y que la cuenta exista sin `deletedAt`. Si falla, rechaza el handshake con `UNAUTHORIZED`.

## Eventos del namespace `/chat`

| Evento | Dirección | Payload | Descripción |
|---|---|---|---|
| `message:send` | cliente → servidor | `{ matchId, body }` | Valida UUID y cuerpo (`1..2000` chars), aplica rate limit (`30/min`), verifica pertenencia al match y ausencia de bloqueo, persiste en PostgreSQL y emite `message:new` |
| `message:new` | servidor → participantes | `{ id, matchId, senderId, body, createdAt }` | Emitido a ambos integrantes del match |
| `message:read` | cliente → servidor | `{ matchId }` | Marca como leídos los mensajes recibidos del par |
| `message:read` | servidor → par | `{ matchId, readerId, readAt }` | Notifica al remitente que sus mensajes fueron leídos |
| `presence:update` | servidor → pares | `{ userId, online }` | Notifica conexión/desconexión a los matches activos sin bloqueo |
| `error` | servidor → cliente | `{ code, message }` | Error estándar (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL_ERROR`) |

## Endpoints HTTP

Un bloqueo activo en cualquiera de los dos sentidos devuelve `403` al consultar el historial o marcar mensajes como leídos. La misma comprobación aplica al envío y al marcado por Socket.IO.

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/matches/:matchId/messages?cursor=&limit=` | Sí (`requireAuth`) | Devuelve el historial paginado de mensajes (`200 { messages, nextCursor }`) ordenados de más reciente a más antiguo (`limit` por defecto `30`, máximo `100`). Verifica pertenencia al match (`403`) y validez del `cursor` (`400`). |
| `POST` | `/api/v1/matches/:matchId/messages/read` | Sí (`requireAuth`) | Marca como leídos los mensajes recibidos del match (`200 { matchId, updatedCount, readAt }`) y emite `message:read` por Socket.IO si el par está conectado. |


## Evento adicional: match:new

Evento emitido por el servidor cuando se genera un
match mediante el módulo likes-matches.

| Evento | Dirección | Payload |
| --- | --- | --- |
| match:new | Servidor a cliente | { matchId, userId } |

Se emite a las salas privadas de ambos participantes
después de confirmar la creación del match.

El campo userId identifica al otro participante.

El frontend debe escuchar este evento dentro del
namespace /chat para actualizar el listado de matches
y mostrar la notificación correspondiente.
