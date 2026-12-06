import pino, { type DestinationStream, type LoggerOptions } from "pino";
import { env } from "../config/env.js";

/**
 * Logger estructurado (JSON) — ver ADR-0011 (docs/adr/0011-observabilidad.md).
 * Redacta campos sensibles y evita registrar credenciales, tokens, IPs o
 * contenido de respuestas y reportes.
 */
export const loggerOptions: LoggerOptions = {
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.remoteAddress",
      "req.remotePort",
      "clientIp",
      "ip",
      "email",
      "password",
      "passwordHash",
      "token",
      "refreshToken",
      "cookie",
      "authorization",
      "answer",
      "bio",
      "comment",
      "details",
      "reason",
      "body",
    ],
    censor: "[REDACTED]",
  },
  transport:
    env.NODE_ENV === "development"
      ? { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss" } }
      : undefined,
};

export function createLogger(destination?: DestinationStream) {
  return destination
    ? pino({ ...loggerOptions, transport: undefined }, destination)
    : pino(loggerOptions);
}

export const logger = createLogger();