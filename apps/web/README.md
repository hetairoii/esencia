# apps/web — Frontend de Esencia

SPA en React, Vite y TypeScript, desplegada en Vercel. La arquitectura se describe en [`docs/02-arquitectura.md`](../../docs/02-arquitectura.md) y el recorrido de pantallas en [`DIA-16`](../../docs/diagramas/DIA-16-wireflow.md).

## Ejecución local

```bash
cp .env.example .env
npm install
npm run dev
```

La aplicación se sirve en `http://localhost:5173`. En desarrollo, Vite reenvía tanto `/api/*` como `/socket.io/*` (WebSocket) hacia `http://localhost:8080` (`API_PROXY_TARGET` si la API local usa otro puerto).

## Producción (Vercel + Render)

- **HTTP (`/api/v1/*`):** el cliente usa rutas relativas en mismo origen y [`vercel.json`](vercel.json) reenvía `/api/*` a Render (manteniendo cookies de primera parte).
- **WebSocket (`/chat`):** los rewrites HTTP de Vercel no hacen upgrade de WebSocket nativo. En desarrollo basta `io("/chat")` por el proxy de Vite; en producción se recomienda configurar `VITE_WS_URL=https://esencia-api-3vie.onrender.com` en Vercel para conectar por WSS directo (`io(`${import.meta.env.VITE_WS_URL ?? ""}/chat`, { auth: { token } })`), manteniendo el rewrite `/socket.io/*` como respaldo de *long-polling*.

## Estado

Incluye una página de estado ([`App.tsx`](src/App.tsx)) que consulta `GET /api/v1/health` y `GET /api/v1/ready` de la API y verifica la comunicación entre frontend y backend. Las pantallas de registro, perfil, descubrimiento y chat se construyen según el wireflow y las historias de usuario de [`docs/01-alcance-mvp.md`](../../docs/01-alcance-mvp.md).

## `vercel.json`

Define los *rewrites* para `/api/*`, `/socket.io/*` y el fallback `/(.*) -> /index.html` de `react-router-dom`.
