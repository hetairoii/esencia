import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import type { ListMessagesQueryInput, SendMessageInput } from "./chat.schemas.js";

export interface MatchPeer {
  matchId: string;
  peerUserId: string;
}

export interface ChatMessagePayload {
  id: string;
  matchId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ChatMessageHistoryItem extends ChatMessagePayload {
  readAt: string | null;
}

export interface ListMessagesResult {
  messages: ChatMessageHistoryItem[];
  nextCursor: string | null;
}

export interface SendMessageResult {
  message: ChatMessagePayload;
  peerUserId: string;
  participants: [string, string];
}

export interface MarkReadResult {
  matchId: string;
  readerId: string;
  readAt: string;
  updatedCount: number;
  peerUserId: string;
}

/** Verifica que el match exista y que el usuario sea uno de sus dos participantes. */
export async function getMatchForParticipant(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: { id: true, userAId: true, userBId: true },
  });
  if (!match) throw notFound("Conversación no encontrada");

  if (match.userAId !== userId && match.userBId !== userId) {
    throw forbidden("No perteneces a esta conversación");
  }

  const peerUserId = match.userAId === userId ? match.userBId : match.userAId;
  return { match, peerUserId };
}

/** Verifica que no exista un bloqueo activo entre ambos usuarios en ningún sentido. */
export async function assertNotBlocked(userAId: string, userBId: string): Promise<void> {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userAId, blockedId: userBId },
        { blockerId: userBId, blockedId: userAId },
      ],
    },
    select: { id: true },
  });
  if (block) {
    throw forbidden("No es posible interactuar con este usuario");
  }
}

/** Lista los matches del usuario excluyendo pares con bloqueo activo. */
export async function listUserMatchPeers(userId: string): Promise<MatchPeer[]> {
  const [matches, blocks] = await Promise.all([
    prisma.match.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      select: { id: true, userAId: true, userBId: true },
    }),
    prisma.block.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      select: { blockerId: true, blockedId: true },
    }),
  ]);

  const blockedIds = new Set(blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId)));

  return matches
    .map((m) => ({
      matchId: m.id,
      peerUserId: m.userAId === userId ? m.userBId : m.userAId,
    }))
    .filter((item) => !blockedIds.has(item.peerUserId));
}

/** Lista el historial de mensajes de un match paginado por cursor (más recientes primero). */
export async function listMatchMessages(
  userId: string,
  matchId: string,
  query: ListMessagesQueryInput,
): Promise<ListMessagesResult> {
  await getMatchForParticipant(matchId, userId);

  if (query.cursor) {
    const anchor = await prisma.message.findFirst({
      where: { id: query.cursor, matchId },
      select: { id: true },
    });
    if (!anchor) {
      throw badRequest("El cursor indicado no pertenece a esta conversación");
    }
  }

  const rows = await prisma.message.findMany({
    where: { matchId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: query.limit + 1,
    ...(query.cursor
      ? {
          cursor: { id: query.cursor },
          skip: 1,
        }
      : {}),
    select: {
      id: true,
      matchId: true,
      senderId: true,
      body: true,
      createdAt: true,
      readAt: true,
    },
  });

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  const nextCursor = hasMore ? page[page.length - 1]!.id : null;

  return {
    messages: page.map((m) => ({
      id: m.id,
      matchId: m.matchId,
      senderId: m.senderId,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
      readAt: m.readAt ? m.readAt.toISOString() : null,
    })),
    nextCursor,
  };
}

/** Persiste un mensaje de texto tras validar pertenencia al match y ausencia de bloqueo. */
export async function sendMessage(senderId: string, input: SendMessageInput): Promise<SendMessageResult> {
  const { match, peerUserId } = await getMatchForParticipant(input.matchId, senderId);
  await assertNotBlocked(senderId, peerUserId);

  const created = await prisma.message.create({
    data: {
      matchId: match.id,
      senderId,
      body: input.body,
    },
    select: {
      id: true,
      matchId: true,
      senderId: true,
      body: true,
      createdAt: true,
    },
  });

  logger.info(
    { event: "chat.message.sent", userId: senderId, matchId: match.id, messageId: created.id },
    "Mensaje de chat persistido",
  );

  return {
    message: {
      id: created.id,
      matchId: created.matchId,
      senderId: created.senderId,
      body: created.body,
      createdAt: created.createdAt.toISOString(),
    },
    peerUserId,
    participants: [match.userAId, match.userBId],
  };
}

/** Marca como leídos todos los mensajes recibidos pendientes en un match. */
export async function markMessagesAsRead(userId: string, matchId: string, requestId?: string): Promise<MarkReadResult> {
  const { peerUserId } = await getMatchForParticipant(matchId, userId);
  const readAt = new Date();

  const updated = await prisma.message.updateMany({
    where: {
      matchId,
      senderId: { not: userId },
      readAt: null,
    },
    data: { readAt },
  });

  if (updated.count > 0) {
    logger.info(
      { event: "chat.messages.read", userId, matchId, requestId, updatedCount: updated.count },
      "Mensajes marcados como leídos",
    );
  }

  return {
    matchId,
    readerId: userId,
    readAt: readAt.toISOString(),
    updatedCount: updated.count,
    peerUserId,
  };
}
