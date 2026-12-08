
import { Prisma } from "@prisma/client";
import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { invalidateDiscoveryCache } from "../discovery/discovery.service.js";

/**
 * Indica si alguno de los dos usuarios ha bloqueado al otro.
 */
export async function isBlocked(
  userAId: string,
  userBId: string,
  db: Pick<Prisma.TransactionClient, "block"> = prisma,
): Promise<boolean> {
  const block = await db.block.findFirst({
    where: {
      OR: [
        { blockerId: userAId, blockedId: userBId },
        { blockerId: userBId, blockedId: userAId },
      ],
    },
    select: { id: true },
  });

  return block !== null;
}

/**
 * Aplica un bloqueo entre dos usuarios.
 */
export async function blockUser(
  blockerId: string,
  blockedId: string,
): Promise<void> {
  if (blockerId === blockedId) {
    throw badRequest("No puedes bloquearte a ti mismo");
  }

  const activeUsers = await prisma.user.count({
    where: {
      id: { in: [blockerId, blockedId] },
      deletedAt: null,
    },
  });

  if (activeUsers !== 2) {
    throw notFound("Usuario no encontrado");
  }

  try {
    await prisma.block.createMany({
      data: [{ blockerId, blockedId }],
      skipDuplicates: true,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      throw notFound("Usuario no encontrado");
    }

    throw err;
  }

  await invalidateDiscoveryCache(blockerId, blockedId);
}

/**
 * Retira el bloqueo de un usuario.
 */
export async function unblockUser(
  blockerId: string,
  blockedId: string,
): Promise<void> {
  await prisma.block.deleteMany({
    where: { blockerId, blockedId },
  });

  await invalidateDiscoveryCache(blockerId, blockedId);
}

export interface CreatedReport {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  details: string | null;
  createdAt: Date;
}

/**
 * Registra un reporte de seguridad.
 */
export async function reportUser(
  reporterId: string,
  reportedId: string,
  reason: string,
  details?: string,
): Promise<CreatedReport> {
  if (reporterId === reportedId) {
    throw badRequest("No puedes reportarte a ti mismo");
  }

  const activeUsers = await prisma.user.count({
    where: {
      id: { in: [reporterId, reportedId] },
      deletedAt: null,
    },
  });

  if (activeUsers !== 2) {
    throw notFound("Usuario no encontrado");
  }

  try {
    return await prisma.report.create({
      data: {
        reporterId,
        reportedId,
        reason,
        details: details || null,
      },
      select: {
        id: true,
        reporterId: true,
        reportedId: true,
        reason: true,
        details: true,
        createdAt: true,
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      throw notFound("Usuario no encontrado");
    }

    throw err;
  }
}

/**
 * NUEVO:
 *
 * Recupera los usuarios bloqueados por el usuario autenticado.
 *
 * Los bloqueos se leen directamente desde PostgreSQL.
 * Solo devolvemos identificador, alias y fecha de bloqueo.
 *
 * No exponemos correos electrónicos ni otros datos privados.
 */
export async function listBlockedUsers(blockerId: string) {
  const blocks = await prisma.block.findMany({
    where: { blockerId },
    orderBy: { createdAt: "desc" },
    select: {
      blockedId: true,
      createdAt: true,
      blocked: {
        select: {
          deletedAt: true,
          profile: {
            select: { alias: true },
          },
        },
      },
    },
  });

  return blocks.map((block) => ({
    userId: block.blockedId,
    alias:
      block.blocked.deletedAt !== null
        ? "Cuenta eliminada"
        : block.blocked.profile?.alias ?? "Cuenta sin perfil",
    blockedAt: block.createdAt.toISOString(),
  }));
}
