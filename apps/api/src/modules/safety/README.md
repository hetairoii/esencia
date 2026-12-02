# Módulo `safety`

Este módulo gestiona los bloqueos entre cuentas.

## Bloqueos

Las dos rutas requieren `Authorization: Bearer <accessToken>`.

| Acción | Solicitud | Resultado |
| --- | --- | --- |
| Bloquear | `POST /api/v1/blocks` con `{ "userId": "<uuid>" }` | `204 No Content`, también si el bloqueo ya existe. |
| Desbloquear | `DELETE /api/v1/blocks/:userId` | `204 No Content`, también si no había un bloqueo en esa dirección. |

El servidor toma del token el identificador de quien bloquea o desbloquea.
El desbloqueo conserva cualquier bloqueo hecho por la otra cuenta. Un UUID inválido
o un intento de bloquearse a uno mismo devuelve `400`. Bloquear a un usuario
inexistente o dado de baja devuelve `404`. Las solicitudes sin una sesión válida
devuelven `401`.

Los módulos que necesitan respetar los bloqueos pueden importar
`isBlocked(userAId, userBId)` del servicio de seguridad. La consulta devuelve
`true` si cualquiera de los dos usuarios bloqueó al otro. El efecto sobre
descubrimiento, likes y chat se aplica cuando cada módulo incorpora esta consulta.
