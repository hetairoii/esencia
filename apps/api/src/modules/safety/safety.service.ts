import { Prisma } from "@prisma/client";
import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { invalidateDiscoveryCache } from "../discovery/discovery.service.js";

/** Indica si alguno de los dos usuarios ha bloqueado al otro. */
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

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  if (blockerId === blockedId) throw badRequest("No puedes bloquearte a ti mismo");

  const activeUsers = await prisma.user.count({
    where: { id: { in: [blockerId, blockedId] }, deletedAt: null },
  });
  if (activeUsers !== 2) throw notFound("Usuario no encontrado");

  try {
    // PostgreSQL omite el duplicado incluso si llegan dos solicitudes a la vez.
    await prisma.block.createMany({
      data: [{ blockerId, blockedId }],
      skipDuplicates: true,
    });
  } catch (err) {
    // Alguno de los usuarios pudo eliminarse después de la comprobación.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw notFound("Usuario no encontrado");
    }
    throw err;
  }
  await invalidateDiscoveryCache(blockerId, blockedId);
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  await prisma.block.deleteMany({ where: { blockerId, blockedId } });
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

export async function reportUser(
  reporterId: string,
  reportedId: string,
  reason: string,
  details?: string,
): Promise<CreatedReport> {
  if (reporterId === reportedId) throw badRequest("No puedes reportarte a ti mismo");

  const activeUsers = await prisma.user.count({
    where: { id: { in: [reporterId, reportedId] }, deletedAt: null },
  });
  if (activeUsers !== 2) throw notFound("Usuario no encontrado");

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
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw notFound("Usuario no encontrado");
    }
    throw err;
  }
}