import { env } from "../config/env.js";

export async function initSentry(dsn = env.SENTRY_DSN) {
  if (!dsn?.trim()) return;

  const { init } = await import("@sentry/node");
  return init({
    dsn: dsn.trim(),
    environment: env.NODE_ENV,
    // Solo se envían las excepciones capturadas por el manejador HTTP central.
    defaultIntegrations: false,
    skipOpenTelemetrySetup: true,
    sendDefaultPii: false,
  });
}
