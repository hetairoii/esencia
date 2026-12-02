# Módulo `prompts`

`GET /api/v1/prompts` es público. Devuelve HTTP 200 y una lista de preguntas activas
con la forma `[{ "id": "...", "text": "¿Qué te inspira?" }]`. Si el catálogo
no contiene preguntas activas, devuelve `[]`.

**Responsabilidad:** catálogo de preguntas guiadas (*prompts*) y gestión de las respuestas del usuario, con un mínimo de 3 para que el perfil sea descubrible.

**Implementación:** Sprint 1 ([`docs/07-plan-trabajo.md`](../../../../../docs/07-plan-trabajo.md)).

**Referencias:** [`docs/04-api.md`](../../../../../docs/04-api.md#5-prompts-prompts--cu-05) · [DIA-09](../../../../../docs/diagramas/DIA-09-secuencia-perfil.md)
