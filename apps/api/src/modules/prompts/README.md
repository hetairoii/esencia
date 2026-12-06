# Módulo `prompts`

Este módulo publica el catálogo de preguntas y guarda las respuestas del perfil.

## Consultar el catálogo

`GET /api/v1/prompts` es público. Devuelve `200 OK` con un arreglo de preguntas
activas ordenado por texto. Devuelve `[]` si el catálogo no tiene preguntas activas.

```json
[{ "id": "bc365443-7452-4a44-a06f-59cbe28994ef", "text": "¿Qué te inspira?" }]
```

## Reemplazar las respuestas del perfil

`PUT /api/v1/users/me/profile/answers` requiere las cabeceras
`Authorization: Bearer <accessToken>` y `Content-Type: application/json`.
Usa los identificadores del catálogo y envía el conjunto completo que quieres conservar.

```json
{
  "answers": [
    { "promptId": "bc365443-7452-4a44-a06f-59cbe28994ef", "answer": "Leer ciencia ficción." }
  ]
}
```

Se aceptan hasta cinco respuestas a preguntas activas y distintas. El servidor
recorta los espacios en los extremos y rechaza los textos vacíos. Cada pregunta
omitida pierde su respuesta anterior. Para borrar todas, envía `{ "answers": [] }`.

La API devuelve `200 OK` con las respuestas en el orden enviado y el valor de
`isDiscoverable` recalculado. Un perfil puede aparecer en descubrimiento si tiene
una biografía de al menos 300 caracteres, tres respuestas o más y preferencias guardadas.

```json
{
  "answers": [
    {
      "id": "c9dd1c4d-e711-40fd-8797-51e8d1f529ea",
      "promptId": "bc365443-7452-4a44-a06f-59cbe28994ef",
      "promptText": "¿Qué te inspira?",
      "answer": "Leer ciencia ficción.",
      "createdAt": "2026-12-01T12:00:00.000Z"
    }
  ],
  "isDiscoverable": false
}
```

| HTTP | Código | Cuándo ocurre |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | El cuerpo es inválido o incluye preguntas inexistentes o inactivas. Las respuestas previas se conservan. |
| `401` | `UNAUTHORIZED` | Falta el token, es inválido o venció. |
| `404` | `NOT_FOUND` | El usuario autenticado todavía no tiene un perfil. |
