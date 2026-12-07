# apps/api — Backend de Esencia

API REST y WebSocket (Socket.IO) en Node.js 20, Express y TypeScript, contenerizada con Docker. La arquitectura se describe en [`docs/02-arquitectura.md`](../../docs/02-arquitectura.md) y el contrato de la API en [`docs/04-api.md`](../../docs/04-api.md).

## Imagen Docker

El archivo [`Dockerfile`](Dockerfile) construye una imagen de producción mediante **multi-stage build** sobre `node:20-alpine`:

### Etapas y capas

1. **Etapa `build` (`node:20-alpine`):**
   - Instala `openssl` (`apk add --no-cache openssl`), requerido por el binario de Prisma `linux-musl-openssl-3.0.x` definido en `prisma/schema.prisma`.
   - Copia primero `package.json`, `package-lock.json` y `prisma/` antes del código fuente para maximizar la caché de capas de Docker al instalar dependencias (`npm install`) y generar el cliente (`npx prisma generate`).
   - Copia `tsconfig.json` y `src/`, y compila TypeScript a JavaScript en `dist/` (`npm run build`).
2. **Etapa `runtime` (`node:20-alpine`):**
   - Define `NODE_ENV=production` e instala únicamente `openssl`.
   - Crea el grupo y usuario sin privilegios `esencia` (`adduser -S esencia -G esencia`) para ejecutar el proceso fuera de `root`.
   - Copia `package.json`, `package-lock.json` y `prisma/`, instala solo dependencias de producción (`npm install --omit=dev`) y genera el cliente de Prisma.
   - Copia únicamente los artefactos compilados desde `build` (`/app/dist`) y cambia al usuario `USER esencia`.
   - Arranca con `CMD ["node", "dist/index.js"]`.

### Puertos y Healthcheck

- **Puerto expuesto:** `EXPOSE 8080` (configurable mediante la variable de entorno `PORT`; Render la inyecta automáticamente en producción).
- **Healthcheck integrado:** ejecuta cada `30s` (timeout `5s`, `start-period` `15s`, `3` reintentos) una petición HTTP nativa con `fetch` a `http://localhost:${PORT:-8080}/api/v1/health`.

### Variables de entorno del contenedor

Se validan al arrancar mediante Zod en [`src/config/env.ts`](src/config/env.ts) (fallo rápido si falta alguna requerida). En local se cargan desde `.env` y en producción desde el panel de Render:

| Variable | Requerida | Valor por defecto | Descripción |
|---|---|---|---|
| `NODE_ENV` | No | `development` | Entorno de ejecución (`development`, `test`, `production`). |
| `PORT` | No | `8080` | Puerto HTTP/WebSocket en el que escucha Express y Socket.IO. |
| `DATABASE_URL` | Sí | — | URL de PostgreSQL (pooler `6543` en Supabase para la aplicación). |
| `DIRECT_URL` | Migraciones | — | Conexión directa PostgreSQL (`5432`) usada por Prisma Migrate. |
| `REDIS_URL` | Sí | — | URL de Redis / Upstash para caché del feed, rate limit y adaptador Socket.IO. |
| `JWT_ACCESS_SECRET` | Sí | — | Secreto de firma para access tokens (mínimo 16 caracteres). |
| `JWT_REFRESH_SECRET` | Sí | — | Secreto de firma para refresh tokens (mínimo 16 caracteres). |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Vigencia del access token JWT. |
| `JWT_REFRESH_EXPIRES_IN` | No | `30d` | Vigencia de la cookie de refresh token. |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Orígenes permitidos (REST y Socket.IO), separados por comas. |
| `TRUST_PROXY` | No | `1` | Saltos de proxy delante de la API (`2` en producción: Vercel → Render). |
| `COOKIE_SAME_SITE` | No | `lax` | Política `SameSite` de la cookie (`lax`, `strict` o `none`). |
| `SENTRY_DSN` | No | — | DSN de Sentry para captura de errores 500; si se omite, Sentry queda desactivado. |
| `LOG_LEVEL` | No | `info` | Nivel de logs estructurados de Pino (`silent`, `error`, `warn`, `info`, `debug`, etc.). |

### Construcción y ejecución manual

    docker build -t esencia-api .
    docker run --rm -p 8080:8080 --env-file .env esencia-api

En desarrollo se recomienda `docker compose up --build` desde la raíz del repositorio, que además levanta PostgreSQL y Redis ([`README.md`](../../README.md)).

## Ejecución local sin Docker

    cp .env.example .env   # ajustar DATABASE_URL y REDIS_URL si no se usa docker compose
    npm install
    npm run prisma:generate
    npm run dev

## Estructura

    src/
    ├── index.ts             Arranque del servidor HTTP y Socket.IO
    ├── app.ts               Configuración de Express (middlewares, rutas y Sentry)
    ├── config/env.ts        Validación de variables de entorno con Zod
    ├── lib/
    │   ├── cache.ts         Helper cache-aside del feed en Redis (TTL 5 min)
    │   ├── logger.ts        Instancia de pino
    │   ├── prisma.ts        Cliente de Prisma (singleton)
    │   ├── rate-limit.ts    Limitadores distribuidos respaldados en Redis
    │   ├── redis.ts         Cliente de Redis (ioredis, singleton)
    │   └── sentry.ts        Inicialización condicional de @sentry/node
    └── modules/
        ├── health/          Implementado: GET /health y GET /ready
        ├── auth/            Implementado: registro, login, refresh rotativo y logout
        ├── users/           Implementado: perfil, preferencias, intereses y baja/anonimización
        ├── prompts/         Implementado: catálogo de preguntas y respuestas de perfil
        ├── discovery/       Implementado: GET /discovery/feed con cache-aside en Redis
        ├── likes-matches/   Pendiente (Sprint 2); likesLimiter en src/lib/rate-limit.ts
        ├── chat/            Implementado: Socket.IO /chat + Redis adapter + historial y lectura
        └── safety/          Implementado: bloqueos y reportes

## Seguimiento de errores con Sentry

Define `SENTRY_DSN` en el entorno de la API (en Render, en las variables del servicio) y reinicia el proceso para activar el envío de excepciones HTTP inesperadas (`500`). Si se omite o queda vacía, la API funciona con sus logs habituales. Las respuestas de validación `400` y errores de negocio `4xx` no generan eventos en Sentry.

## Logs de negocio

Los cambios confirmados emiten eventos a nivel `info` con el identificador interno del usuario. Los eventos HTTP incluyen `requestId` para correlacionarlos con la petición. En Socket.IO, el envío se identifica por `matchId` y `messageId`, y la lectura por `matchId` y el número de mensajes actualizados.

| Módulo | Eventos |
| --- | --- |
| Autenticación | `auth.account.registered`, `auth.session.started`, `auth.session.refreshed` |
| Usuarios | `users.profile.saved`, `users.preferences.saved`, `users.account.deleted` |
| Prompts | `profile.answers.saved` |
| Safety | `safety.block.applied`, `safety.block.cleared`, `safety.report.created` |
| Likes y matches | `likes.reaction.created` |
| Chat | `chat.message.sent`, `chat.messages.read` |

Los eventos omiten credenciales, tokens, correos, contenido de perfiles, respuestas, mensajes y reportes. Una lectura repetida de chat con cero mensajes actualizados solo deja el registro HTTP cuando se solicita por esa vía. Discovery conserva el registro HTTP de método, ruta y estado. El cierre de sesión también se observa en el registro HTTP, ya que su respuesta idempotente se usa incluso si no había una sesión activa.

## Base de datos local

    docker compose up -d postgres redis        # desde la raíz del repositorio
    npm run prisma:migrate:dev                 # aplica las migraciones (en apps/api)
    npm run prisma:seed                        # catálogo de prompts e intereses (idempotente)

Si el puerto 5432 de tu máquina está ocupado (por ejemplo, por un PostgreSQL instalado en Windows), define `POSTGRES_PORT=5433` en el `.env` de la raíz y ajusta el puerto en `DATABASE_URL` y `DIRECT_URL` de `apps/api/.env`.

## Pruebas

    npm test

Las pruebas de integración usan un PostgreSQL real en el schema `test` (no tocan tus datos de desarrollo) y aplican las migraciones automáticamente al empezar. Requieren `docker compose up -d postgres`. Si usas otro puerto, define `TEST_DATABASE_URL`:

    TEST_DATABASE_URL="postgresql://esencia:esencia_dev_password@localhost:5433/esencia?schema=test" npm test
