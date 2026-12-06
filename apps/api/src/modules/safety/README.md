# Módulo `safety`

Este módulo gestiona los bloqueos entre cuentas y registra reportes para revisión manual.
Las tres rutas requieren `Authorization: Bearer <accessToken>`. Las solicitudes POST
reciben JSON con `Content-Type: application/json`.

## Bloqueos

| Acción | Solicitud | Resultado |
| --- | --- | --- |
| Bloquear | `POST /api/v1/blocks` con `{ "userId": "<uuid>" }` | `204 No Content`, también si el bloqueo ya existe. |
| Desbloquear | `DELETE /api/v1/blocks/:userId` | `204 No Content`, también si no había un bloqueo en esa dirección. |

El servidor toma del token el identificador de quien bloquea o desbloquea.
El desbloqueo conserva cualquier bloqueo hecho por la otra cuenta. Un UUID inválido
o un intento de bloquearse a uno mismo devuelve `400`. Bloquear a un usuario
inexistente o dado de baja devuelve `404`. Las solicitudes sin una sesión válida
devuelven `401`.

## Reportar una cuenta

`POST /api/v1/reports` registra un reporte. El token identifica a quien reporta.
El campo `userId` identifica a la persona reportada. Cada solicitud válida crea
un registro nuevo. El bloqueo se solicita por separado.

| Campo | Regla |
| --- | --- |
| `userId` | UUID de otra cuenta activa. |
| `reason` | Texto obligatorio de 1 a 100 caracteres tras recortar espacios en los extremos. |
| `details` | Texto opcional de hasta 1000 caracteres tras recortar espacios. Si se omite o queda vacío, se guarda como `null`. |

Ejemplo de solicitud:

```json
{
  "userId": "01894c82-f58c-4796-bccd-e57033bcd09b",
  "reason": "Acoso",
  "details": "Recibí mensajes ofensivos repetidos."
}
```

Ejemplo de respuesta (`201 Created`):

```json
{
  "report": {
    "id": "08bf16ab-b97a-4d66-8b79-784413ec1220",
    "reporterId": "a5d52ccf-0dcc-4c3c-a086-b9d95d1daa09",
    "reportedId": "01894c82-f58c-4796-bccd-e57033bcd09b",
    "reason": "Acoso",
    "details": "Recibí mensajes ofensivos repetidos.",
    "createdAt": "2026-12-02T12:00:00.000Z"
  }
}
```

| HTTP | Código | Motivo |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Cuerpo inválido o intento de reportar la propia cuenta. |
| `401` | `UNAUTHORIZED` | Falta el token de acceso, es inválido o ha vencido. |
| `404` | `NOT_FOUND` | Alguna de las dos cuentas no existe o está dada de baja. |

## Consulta compartida de bloqueos

El [servicio de seguridad](./safety.service.ts) exporta `isBlocked(userAId, userBId, db?)`.
Devuelve una promesa que resuelve a `true` si existe un bloqueo en cualquiera
de los dos sentidos. El tercer argumento permite consultar dentro de una transacción Prisma.

| Módulo | Estado | Cómo aplica el bloqueo |
| --- | --- | --- |
| [Descubrimiento](../discovery/discovery.service.ts) | Implementado | Filtra los bloqueos enviados y recibidos al consultar perfiles y usa `isBlocked` para comprobar los candidatos antes de devolver el feed, incluidos los recuperados de la caché. |
| [Chat](../chat/chat.service.ts) | Implementado | El envío, el historial y el marcado como leído verifican `isBlocked`. Las notificaciones de presencia filtran los matches bloqueados. |
| [Likes y matches](../likes-matches/README.md) | Implementado | `isBlocked` se comprueba dentro de la transacción antes de registrar la reacción o crear el match. El listado oculta matches con bloqueo activo. |

Para reproducir el caso con dos cuentas activas, A bloquea a B y B bloquea a A.
Si A retira su bloqueo, la consulta sigue devolviendo `true`. Cuando B también
retira el suyo, devuelve `false`. Este escenario y los reportes con y sin detalle
están cubiertos en las [pruebas de integración](../../../tests/safety.test.ts).
