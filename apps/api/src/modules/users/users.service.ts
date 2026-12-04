import type { Prisma } from "@prisma/client";
import { invalidateFeedCache } from "../../lib/cache.js";
import { AppError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
  MIN_DISCOVERABLE_ANSWERS,
  MIN_DISCOVERABLE_BIO_LENGTH,
  type UpsertPreferencesInput,
  type UpsertProfileInput,
} from "./users.schemas.js";

type DbClient = Prisma.TransactionClient | typeof prisma;

const profileInclude = {
  interests: {
    include: {
      interest: { select: { id: true, name: true } },
    },
    orderBy: { interest: { name: "asc" as const } },
  },
  answers: {
    include: {
      prompt: { select: { id: true, text: true } },
    },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.ProfileInclude;

type ProfileWithRelations = Prisma.ProfileGetPayload<{
  include: typeof profileInclude;
}>;

function formatProfile(profile: ProfileWithRelations) {
  return {
    id: profile.id,
    alias: profile.alias,
    city: profile.city,
    gender: profile.gender,
    lookingForGender: profile.lookingForGender,
    relationshipType: profile.relationshipType,
    bio: profile.bio,
    isDiscoverable: profile.isDiscoverable,
    updatedAt: profile.updatedAt,
    interests: profile.interests.map((pi) => pi.interest),
    answers: profile.answers.map((a) => ({
      id: a.id,
      promptId: a.promptId,
      promptText: a.prompt.text,
      answer: a.answer,
      createdAt: a.createdAt,
    })),
  };
}

export async function recomputeDiscoverable(
  userId: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const [profile, preference] = await Promise.all([
    db.profile.findUnique({
      where: { userId },
      select: {
        id: true,
        bio: true,
        isDiscoverable: true,
        answers: { select: { answer: true } },
      },
    }),
    db.preference.findUnique({
      where: { userId },
      select: { id: true },
    }),
  ]);

  if (!profile) {
    return false;
  }

  const validAnswersCount = profile.answers.filter(
    (a) => a.answer.trim().length > 0,
  ).length;

  const isDiscoverable =
    profile.bio.trim().length >= MIN_DISCOVERABLE_BIO_LENGTH &&
    validAnswersCount >= MIN_DISCOVERABLE_ANSWERS &&
    preference !== null;

  if (profile.isDiscoverable !== isDiscoverable) {
    await db.profile.update({
      where: { id: profile.id },
      data: { isDiscoverable },
    });
  }

  return isDiscoverable;
}

export async function getMe(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      birthDate: true,
      createdAt: true,
      profile: { include: profileInclude },
      preference: {
        select: {
          id: true,
          minAge: true,
          maxAge: true,
          city: true,
          lookingForGender: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
  }

  return {
    id: user.id,
    email: user.email,
    birthDate: user.birthDate,
    createdAt: user.createdAt,
    profile: user.profile ? formatProfile(user.profile) : null,
    preference: user.preference,
  };
}

export async function upsertMyProfile(userId: string, input: UpsertProfileInput) {
  const { interestIds, ...profileFields } = input;

  const formatted = await prisma.$transaction(async (tx) => {
    const activeUser = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!activeUser) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }

    const profile = await tx.profile.upsert({
      where: { userId },
      create: {
        userId,
        ...profileFields,
      },
      update: profileFields,
      select: { id: true },
    });

    if (interestIds !== undefined) {
      const uniqueIds = Array.from(new Set(interestIds));

      if (uniqueIds.length > 0) {
        const existing = await tx.interest.findMany({
          where: { id: { in: uniqueIds } },
          select: { id: true },
        });
        if (existing.length !== uniqueIds.length) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Uno o más intereses seleccionados no existen",
          );
        }
      }

      await tx.profileInterest.deleteMany({
        where: { profileId: profile.id },
      });

      if (uniqueIds.length > 0) {
        await tx.profileInterest.createMany({
          data: uniqueIds.map((interestId) => ({
            profileId: profile.id,
            interestId,
          })),
        });
      }
    }

    await recomputeDiscoverable(userId, tx);

    const updated = await tx.profile.findUniqueOrThrow({
      where: { id: profile.id },
      include: profileInclude,
    });

    return formatProfile(updated);
  });

  await invalidateFeedCache(userId);
  return formatted;
}

export async function upsertMyPreferences(
  userId: string,
  input: UpsertPreferencesInput,
) {
  const result = await prisma.$transaction(async (tx) => {
    const activeUser = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!activeUser) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }

    const preference = await tx.preference.upsert({
      where: { userId },
      create: {
        userId,
        ...input,
      },
      update: input,
      select: {
        id: true,
        minAge: true,
        maxAge: true,
        city: true,
        lookingForGender: true,
      },
    });

    const isDiscoverable = await recomputeDiscoverable(userId, tx);

    return { preference, isDiscoverable };
  });

  await invalidateFeedCache(userId);
  return result;
}

export async function deleteMyAccount(userId: string): Promise<void> {
  const now = new Date();
  const anonymizedEmail = `deleted+${userId}@deleted.invalid`;

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });

    if (!user) {
      throw new AppError(404, "NOT_FOUND", "Usuario no encontrado");
    }

    await tx.profile.deleteMany({
      where: { userId },
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        deletedAt: now,
        email: anonymizedEmail,
      },
    });

    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  await invalidateFeedCache(userId);
}

export async function listInterests() {
  return prisma.interest.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}