# apps/api — Backend de Esencia

API REST y WebSocket (Socket.IO) en Node.js 20, Express y TypeScript, contenerizada con Docker. La arquitectura se describe en [`docs/02-arquitectura.md`](../../docs/02-arquitectura.md) y el contrato de la API en [`docs/04-api.md`](../../docs/04-api.md).

## Imagen Docker

- **Build multi-stage.** La etapa `build` instala las dependencias, genera el cliente de Prisma y compila TypeScript a `dist/`. La etapa `runtime` usa `node:20-alpine`, solo dependencias de producción y un usuario no root (`esencia`).
- **Puerto.** `8080` por defecto, configurable con la variable `PORT` (Render la inyecta en producción).
- **Variables de entorno.** Documentadas en [`.env.example`](.env.example). Se inyectan en tiempo de ejecución: en local mediante `.env` (`dotenv`) y en producción desde la configuración del Web Service de Render.
- **Healthcheck.** La imagen define un `HEALTHCHECK` que consulta `/api/v1/health`.

### Construcción y ejecución manual

```bash
docker build -t esencia-api .
docker run --rm -p 8080:8080 --env-file .env esencia-api
```

En desarrollo se recomienda `docker compose up --build` desde la raíz del repositorio, que además levanta PostgreSQL y Redis ([`README.md`](../../README.md)).

## Ejecución local sin Docker

```bash
cp .env.example .env   # ajustar DATABASE_URL y REDIS_URL si no se usa docker compose
npm install
npm run prisma:generate
npm run dev
```

## Estructura

```
src/
├── index.ts             Arranque del servidor HTTP y Socket.IO
├── app.ts               Configuración de Express (middlewares y rutas)
├── config/env.ts        Validación de variables de entorno con Zod
├── lib/
│   ├── logger.ts        Instancia de pino
│   ├── prisma.ts        Cliente de Prisma (singleton)
│   └── redis.ts         Cliente de Redis (ioredis, singleton)
└── modules/
    ├── health/          Implementado: GET /health y GET /ready
    ├── auth/            Implementado: registro, login, refresh rotativo y logout
    ├── users/           Pendiente (Sprint 1–2)
    ├── prompts/         Pendiente (Sprint 1–2)
    ├── discovery/       Pendiente (Sprint 2); helper cache-aside en src/lib/cache.ts
    ├── likes-matches/   Pendiente (Sprint 2); likesLimiter en src/lib/rate-limit.ts
    ├── chat/            Implementado: Socket.IO /chat + Redis adapter + POST /matches/:matchId/messages/read (GET historial pendiente)
    └── safety/          Pendiente (Sprint 4)
```

Cada módulo pendiente de implementación incluye un `README.md` con su responsabilidad. El sprint de implementación de cada uno está en [`docs/07-plan-trabajo.md`](../../docs/07-plan-trabajo.md).

## Variables de entorno de producción

Además de las de `.env.example`, la API lee:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `TRUST_PROXY` | `1` | Número de proxies delante de la API (`2` en producción: Vercel → Render). Condiciona `req.ip` y, con ello, el rate limit. |
| `COOKIE_SAME_SITE` | `lax` | `SameSite` de la cookie de sesión. Basta `lax` con el proxy de Vercel; `none` solo si el frontend llama a la API en otro dominio. |
| `CORS_ORIGIN` | `http://localhost:5173` | Orígenes permitidos (REST y Socket.IO); admite una lista separada por comas. |

## Seguimiento de errores con Sentry

Define `SENTRY_DSN` en el entorno de la API (en Render, en las variables del servicio)
y reinicia el proceso para activar el envío de excepciones HTTP inesperadas. Con
Docker Compose puedes definir la variable en el entorno o en el archivo `.env` de
la raíz. Si se omite o queda vacía, la API funciona con sus logs habituales.
Las respuestas de validación `400` no generan eventos en Sentry.

## Base de datos local

```bash
docker compose up -d postgres redis        # desde la raíz del repositorio
npm run prisma:migrate:dev                 # aplica las migraciones (en apps/api)
npm run prisma:seed                        # catálogo de prompts e intereses (idempotente)
```

Si el puerto 5432 de tu máquina está ocupado (por ejemplo, por un PostgreSQL instalado en Windows), define `POSTGRES_PORT=5433` en el `.env` de la raíz y ajusta el puerto en `DATABASE_URL` y `DIRECT_URL` de `apps/api/.env`.

## Pruebas

```bash
npm test
```

Las pruebas de integración usan un PostgreSQL real, en el schema `test` (no tocan tus datos de desarrollo), y aplican las migraciones automáticamente al empezar. Requieren `docker compose up -d postgres`. Si usas otro puerto, define `TEST_DATABASE_URL`:

```bash
TEST_DATABASE_URL="postgresql://esencia:esencia_dev_password@localhost:5433/esencia?schema=test" npm test
```

Cada módulo incorpora sus pruebas al implementarse ([`docs/08-convenciones.md`](../../docs/08-convenciones.md)); `tests/auth.test.ts` sirve de ejemplo de prueba de integración con Supertest.
