import type { Server as HttpServer } from "node:http";
import { createAdapter } from "@socket.io/redis-adapter";
import type { Redis } from "ioredis";
import { Server as SocketIOServer, type Namespace, type Socket } from "socket.io";
import { ZodError } from "zod";
import { corsOrigins, env } from "../../config/env.js";
import { AppError, rateLimited, unauthorized } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import { consumeChatMessageLimit, type RedisRateLimitClient } from "../../lib/rate-limit.js";
import { redis, withTimeout } from "../../lib/redis.js";
import { verifyAccessToken } from "../auth/tokens.js";
import { readMessagesSchema, sendMessageSchema } from "./chat.schemas.js";
import * as chatService from "./chat.service.js";

export interface SocketErrorPayload {
  code: string;
  message: string;
}

export interface ChatAckResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: SocketErrorPayload;
}

type AckCallback = (response: ChatAckResponse) => void;

export interface ChatServerOptions {
  attachRedisAdapter?: boolean;
  redisClient?: RedisRateLimitClient;
  enableRateLimitInTests?: boolean;
}

export interface ChatServerHandle {
  io: SocketIOServer;
  chatNs: Namespace;
  redisAdapterEnabled: boolean;
  close: () => Promise<void>;
}

let activeChatNs: Namespace | null = null;

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function matchRoom(matchId: string): string {
  return `match:${matchId}`;
}

/** Emite un evento `message:read` si el servidor de Socket.IO está activo (p. ej. tras POST /read). */
export function emitMessageRead(peerUserId: string, payload: { matchId: string; readerId: string; readAt: string }) {
  activeChatNs?.to(userRoom(peerUserId)).emit("message:read", payload);
}
/** Notifica a un usuario cuando se crea un nuevo match. */
export function emitMatchCreated(
  recipientUserId: string,
  payload: {
    matchId: string;
    userId: string;
  },
): void {
  activeChatNs?.to(userRoom(recipientUserId)).emit("match:new", payload);
}

function extractHandshakeToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim().length > 0) {
    return authToken.trim();
  }
  const header = socket.handshake.headers.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    const token = header.slice("Bearer ".length).trim();
    return token.length > 0 ? token : null;
  }
  return null;
}

function toSocketError(err: unknown): SocketErrorPayload {
  if (err instanceof AppError) {
    return { code: err.code, message: err.message };
  }
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return {
      code: "VALIDATION_ERROR",
      message: firstIssue?.message ?? "Datos de entrada inválidos",
    };
  }
  logger.error({ err }, "Error no controlado en evento de Socket.IO /chat");
  return { code: "INTERNAL_ERROR", message: "Error interno del servidor" };
}

async function attachRedisAdapterIfAvailable(
  io: SocketIOServer,
): Promise<{ enabled: boolean; pubClient?: Redis; subClient?: Redis }> {
  const pubClient = redis.duplicate({ lazyConnect: true, maxRetriesPerRequest: null });
  const subClient = redis.duplicate({ lazyConnect: true, maxRetriesPerRequest: null });

  pubClient.on("error", (err: Error) => {
    logger.warn({ err }, "Error en pubClient de Socket.IO Redis adapter");
  });
  subClient.on("error", (err: Error) => {
    logger.warn({ err }, "Error en subClient de Socket.IO Redis adapter");
  });

  try {
    await withTimeout(
      Promise.all([pubClient.connect(), subClient.connect()]),
      1500,
      "Timeout conectando el adaptador Redis de Socket.IO",
    );
    io.adapter(createAdapter(pubClient, subClient));
    logger.info("Adaptador Redis de Socket.IO conectado para /chat");
    return { enabled: true, pubClient, subClient };
  } catch (err) {
    logger.warn({ err }, "No se pudo conectar el adaptador Redis de Socket.IO; operando en instancia única");
    pubClient.disconnect();
    subClient.disconnect();
    return { enabled: false };
  }
}

/**
 * Configura Socket.IO sobre el servidor HTTP, conecta el adaptador de Redis
 * cuando está disponible y expone el namespace `/chat` autenticado por JWT.
 */
export async function createChatServer(
  httpServer: HttpServer,
  options: ChatServerOptions = {},
): Promise<ChatServerHandle> {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: corsOrigins, credentials: true },
  });

  const shouldAttachAdapter = options.attachRedisAdapter ?? true;
  const adapterState = shouldAttachAdapter ? await attachRedisAdapterIfAvailable(io) : { enabled: false };

  const chatNs = io.of("/chat");
  activeChatNs = chatNs;
  let isClosing = false;

  const canPublish = () =>
    !isClosing && (!adapterState.pubClient || adapterState.pubClient.status === "ready");

  chatNs.use(async (socket, next) => {
    try {
      const token = extractHandshakeToken(socket);
      if (!token) return next(unauthorized("Falta el token de acceso"));

      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, deletedAt: true },
      });
      if (!user || user.deletedAt !== null) {
        return next(unauthorized("Token de acceso inválido o cuenta inactiva"));
      }

      socket.data.userId = user.id;
      next();
    } catch (err) {
      next(err instanceof Error ? err : new Error("No autenticado"));
    }
  });

  chatNs.on("connection", (socket) => {
    const userId = socket.data.userId as string;

    // Registrar los listeners de forma síncrona antes de cualquier await para
    // evitar perder eventos emitidos inmediatamente tras el handshake.
    socket.on("message:send", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const input = sendMessageSchema.parse(rawPayload);

        if (env.NODE_ENV !== "test" || options.enableRateLimitInTests) {
          const limitResult = await consumeChatMessageLimit(userId, options.redisClient);
          if (!limitResult.allowed) {
            throw rateLimited("Has superado el límite de mensajes por minuto");
          }
        }

        const saved = await chatService.sendMessage(userId, input);
        await socket.join(matchRoom(saved.message.matchId));

        if (canPublish()) {
          chatNs
            .to(userRoom(saved.participants[0]))
            .to(userRoom(saved.participants[1]))
            .emit("message:new", saved.message);
        }

        if (typeof ack === "function") ack({ ok: true, data: saved.message });
      } catch (err) {
        const errorPayload = toSocketError(err);
        socket.emit("error", errorPayload);
        if (typeof ack === "function") ack({ ok: false, error: errorPayload });
      }
    });

    socket.on("message:read", async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const input = readMessagesSchema.parse(rawPayload);
        const result = await chatService.markMessagesAsRead(userId, input.matchId);
        const readPayload = {
          matchId: result.matchId,
          readerId: result.readerId,
          readAt: result.readAt,
        };

        if (canPublish()) {
          chatNs.to(userRoom(result.peerUserId)).emit("message:read", readPayload);
        }
        if (typeof ack === "function") ack({ ok: true, data: readPayload });
      } catch (err) {
        const errorPayload = toSocketError(err);
        socket.emit("error", errorPayload);
        if (typeof ack === "function") ack({ ok: false, error: errorPayload });
      }
    });

    socket.on("disconnect", async () => {
      if (!canPublish()) return;
      try {
        const remaining = await chatNs.in(userRoom(userId)).fetchSockets();
        if (remaining.length > 0 || !canPublish()) return;

        const peers = await chatService.listUserMatchPeers(userId);
        if (!canPublish()) return;

        for (const peer of peers) {
          chatNs.to(userRoom(peer.peerUserId)).emit("presence:update", { userId, online: false });
        }
      } catch (err) {
        if (!isClosing) {
          logger.warn({ err, userId }, "No se pudo notificar desconexión de presencia");
        }
      }
    });

    void (async () => {
      try {
        await socket.join(userRoom(userId));
        if (!canPublish()) return;

        const peers = await chatService.listUserMatchPeers(userId);
        await Promise.all(peers.map((p) => socket.join(matchRoom(p.matchId))));
        if (!canPublish()) return;

        const mySockets = await chatNs.in(userRoom(userId)).fetchSockets();
        if (mySockets.length === 1 && canPublish()) {
          for (const peer of peers) {
            chatNs.to(userRoom(peer.peerUserId)).emit("presence:update", { userId, online: true });
          }
        }

        // Informa al usuario recién conectado qué pares suyos ya están en línea.
        const seenPeers = new Set<string>();
        for (const peer of peers) {
          if (seenPeers.has(peer.peerUserId)) continue;
          seenPeers.add(peer.peerUserId);
          const peerSockets = await chatNs.in(userRoom(peer.peerUserId)).fetchSockets();
          if (peerSockets.length > 0) {
            socket.emit("presence:update", { userId: peer.peerUserId, online: true });
          }
        }
      } catch (err) {
        if (!isClosing) {
          logger.warn({ err, userId }, "No se pudo inicializar salas o presencia al conectar al chat");
        }
      }
    })();
  });

  const close = async () => {
    isClosing = true;
    if (activeChatNs === chatNs) {
      activeChatNs = null;
    }
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
    // Permite que handlers de `disconnect` pendientes terminen antes de cerrar Redis pub/sub.
    await new Promise((resolve) => setTimeout(resolve, 25));
    if (adapterState.pubClient) {
      await adapterState.pubClient.quit().catch(() => adapterState.pubClient?.disconnect());
    }
    if (adapterState.subClient) {
      await adapterState.subClient.quit().catch(() => adapterState.subClient?.disconnect());
    }
  };

  return {
    io,
    chatNs,
    redisAdapterEnabled: adapterState.enabled,
    close,
  };
}
