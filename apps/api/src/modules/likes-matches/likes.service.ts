
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { invalidateFeedCache } from "../../lib/cache.js";
import { isBlocked } from "../safety/safety.service.js";
import type { CreateLikeInput } from "./likes.schemas.js";

export type CreateLikeResult =
  | { match: false }
  | { match: true; matchId: string };

const MAX_TRANSACTION_ATTEMPTS = 5;

/**
 * Registra una reacción LIKE o PASS.
 * Si existe un LIKE recíproco, crea un match de forma atómica.
 */
export async function createLike(
  fromUserId: string,
  input: CreateLikeInput,
): Promise<CreateLikeResult> {
  const { toUserId, type, answerId, comment } = input;

  if (fromUserId === toUserId) {
    throw badRequest("No puedes dar like o pass a tu propio perfil");
  }

  for (let attempt = 0; attempt < MAX_TRANSACTION_ATTEMPTS; attempt++) {
    try {
      const result = await prisma.$transaction(
        async (tx): Promise<CreateLikeResult> => {
          // Verificar que el usuario destinatario exista y esté activo.
          const targetUser = await tx.user.findFirst({
            where: {
              id: toUserId,
              deletedAt: null,
            },
            select: { id: true },
          });

          if (!targetUser) {
            throw notFound("Usuario no encontrado");
          }

          // Verificar bloqueos en ambas direcciones.
          if (await isBlocked(fromUserId, toUserId, tx)) {
            throw notFound("Usuario no encontrado");
          }

          // Validar que la respuesta citada pertenezca al destinatario.
          if (answerId !== undefined) {
            const answer = await tx.profileAnswer.findFirst({
              where: {
                id: answerId,
                profile: {
                  userId: toUserId,
                },
              },
              select: { id: true },
            });

            if (!answer) {
              throw badRequest(
                "La respuesta citada no pertenece al perfil del destinatario",
              );
            }
          }

          // Registrar la reacción.
          await tx.like.create({
            data: {
              fromUserId,
              toUserId,
              type,
              answerId,
              comment,
            },
          });

          // Un PASS nunca genera un match.
          if (type === "PASS") {
            return { match: false };
          }

          // Buscar un LIKE recíproco.
          const reciprocalLike = await tx.like.findFirst({
            where: {
              fromUserId: toUserId,
              toUserId: fromUserId,
              type: "LIKE",
            },
            select: { id: true },
          });

          if (!reciprocalLike) {
            return { match: false };
          }

          // Ordenar los identificadores para evitar matches duplicados.
          const userAId = fromUserId < toUserId ? fromUserId : toUserId;
          const userBId = fromUserId < toUserId ? toUserId : fromUserId;

          const match = await tx.match.upsert({
            where: {
              userAId_userBId: {
                userAId,
                userBId,
              },
            },
            update: {},
            create: {
              userAId,
              userBId,
            },
            select: { id: true },
          });

          return {
            match: true,
            matchId: match.id,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      // Invalidar la caché después de confirmar la transacción.
      await invalidateFeedCache(fromUserId);

      if (result.match) {
        await invalidateFeedCache(toUserId);
      }

      return result;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // Reintentar ante conflictos entre transacciones concurrentes.
        if (error.code === "P2034") {
          if (attempt < MAX_TRANSACTION_ATTEMPTS - 1) {
            continue;
          }

          throw conflict(
            "No se pudo registrar la reacción. Inténtalo nuevamente",
          );
        }

        // Restricción de unicidad de la reacción.
        if (error.code === "P2002") {
          throw conflict("Ya has reaccionado a este usuario");
        }
      }

      throw error;
    }
  }

  throw conflict("No se pudo registrar la reacción");
}


/**
 * Lista los matches del usuario autenticado,
 * incluyendo la otra persona, el último mensaje
 * y la cantidad de mensajes no leídos.
 */
export async function listMatches(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      OR: [
        { userAId: userId },
        { userBId: userId },
      ],
    },
    select: {
      id: true,
      userAId: true,
      userBId: true,
      createdAt: true,
      userA: {
        select: {
          id: true,
          deletedAt: true,
          profile: {
            select: {
              alias: true,
            },
          },
        },
      },
      userB: {
        select: {
          id: true,
          deletedAt: true,
          profile: {
            select: {
              alias: true,
            },
          },
        },
      },
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
          senderId: true,
          body: true,
          createdAt: true,
          readAt: true,
        },
      },
      _count: {
        select: {
          messages: {
            where: {
              senderId: {
                not: userId,
              },
              readAt: null,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const result = await Promise.all(
    matches.map(async (match) => {
      // Identificar a la otra persona del match.
      const otherUser =
        match.userAId === userId ? match.userB : match.userA;

      // Excluir cuentas eliminadas o perfiles no disponibles.
      if (otherUser.deletedAt !== null || !otherUser.profile) {
        return null;
      }

      // Excluir usuarios bloqueados en cualquier dirección.
      if (await isBlocked(userId, otherUser.id)) {
        return null;
      }

      return {
        matchId: match.id,
        userId: otherUser.id,
        alias: otherUser.profile.alias,
        createdAt: match.createdAt,
        lastMessage: match.messages[0] ?? null,
        unreadCount: match._count.messages,
      };
    }),
  );

  return result.filter((match) => match !== null);
}
