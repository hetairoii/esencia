import { getOrLoadFeed, invalidateFeedCache } from "../../lib/cache.js";
import { forbidden, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { isBlocked } from "../safety/safety.service.js";
import { MAX_DISCOVERY_LIMIT } from "./discovery.schemas.js";

const ANY_GENDER = "todos";

export interface DiscoveryCandidate {
  userId: string;
  profile: {
    id: string;
    alias: string;
    age: number;
    city: string;
    gender: string;
    relationshipType: string;
    bio: string;
    interests: { id: string; name: string }[];
    answers: {
      id: string;
      promptId: string;
      promptText: string;
      answer: string;
    }[];
  };
}

export function calculateAge(birthDate: Date, now = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
    age -= 1;
  }
  return age;
}

function birthDateRangeForAge(minAge: number, maxAge: number, now = new Date()) {
  const maxBirthDate = new Date(
    Date.UTC(now.getUTCFullYear() - minAge, now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
  );
  const minBirthDate = new Date(
    Date.UTC(now.getUTCFullYear() - (maxAge + 1), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
  );
  return { gt: minBirthDate, lte: maxBirthDate };
}

export async function invalidateDiscoveryCache(...userIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(userIds));
  await Promise.all(uniqueIds.map((id) => invalidateFeedCache(id)));
}

export async function getDiscoveryFeed(
  userId: string,
  limit: number,
): Promise<DiscoveryCandidate[]> {
  const me = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      birthDate: true,
      profile: {
        select: {
          city: true,
          gender: true,
          isDiscoverable: true,
        },
      },
      preference: {
        select: {
          minAge: true,
          maxAge: true,
          city: true,
          lookingForGender: true,
        },
      },
    },
  });

  if (!me) {
    throw notFound("Usuario no encontrado");
  }

  if (!me.profile || !me.preference || !me.profile.isDiscoverable) {
    throw forbidden("Completa tu perfil y preferencias para explorar personas");
  }

  const myProfile = me.profile;
  const myPreference = me.preference;

  const { data: candidates, source } = await getOrLoadFeed<DiscoveryCandidate[]>(
    userId,
    async () => {
      const now = new Date();
      const myAge = calculateAge(me.birthDate, now);
      const myLookingFor = myPreference.lookingForGender.trim().toLowerCase();

      const rawCandidates = await prisma.user.findMany({
        where: {
          id: { not: userId },
          deletedAt: null,
          birthDate: birthDateRangeForAge(myPreference.minAge, myPreference.maxAge, now),
          profile: {
            is: {
              isDiscoverable: true,
              city: { equals: myPreference.city, mode: "insensitive" },
              ...(myLookingFor !== ANY_GENDER
                ? { gender: { equals: myPreference.lookingForGender, mode: "insensitive" } }
                : {}),
            },
          },
          preference: {
            is: {
              minAge: { lte: myAge },
              maxAge: { gte: myAge },
              city: { equals: myProfile.city, mode: "insensitive" },
              OR: [
                { lookingForGender: { equals: ANY_GENDER, mode: "insensitive" } },
                { lookingForGender: { equals: myProfile.gender, mode: "insensitive" } },
              ],
            },
          },
          likesReceived: { none: { fromUserId: userId } },
          blocksMade: { none: { blockedId: userId } },
          blocksReceived: { none: { blockerId: userId } },
          matchesAsA: { none: { userBId: userId } },
          matchesAsB: { none: { userAId: userId } },
        },
        select: {
          id: true,
          birthDate: true,
          profile: {
            select: {
              id: true,
              alias: true,
              city: true,
              gender: true,
              relationshipType: true,
              bio: true,
              updatedAt: true,
              interests: {
                select: {
                  interest: { select: { id: true, name: true } },
                },
                orderBy: { interest: { name: "asc" } },
              },
              answers: {
                select: {
                  id: true,
                  promptId: true,
                  answer: true,
                  prompt: { select: { text: true } },
                },
                orderBy: { createdAt: "asc" },
              },
            },
          },
        },
        orderBy: { profile: { updatedAt: "desc" } },
        take: MAX_DISCOVERY_LIMIT,
      });

      const loaded: DiscoveryCandidate[] = [];
      for (const candidate of rawCandidates) {
        if (!candidate.profile) continue;

        const age = calculateAge(candidate.birthDate, now);
        if (age < myPreference.minAge || age > myPreference.maxAge) continue;
        if (await isBlocked(userId, candidate.id)) continue;

        loaded.push({
          userId: candidate.id,
          profile: {
            id: candidate.profile.id,
            alias: candidate.profile.alias,
            age,
            city: candidate.profile.city,
            gender: candidate.profile.gender,
            relationshipType: candidate.profile.relationshipType,
            bio: candidate.profile.bio,
            interests: candidate.profile.interests.map((pi) => pi.interest),
            answers: candidate.profile.answers.map((a) => ({
              id: a.id,
              promptId: a.promptId,
              promptText: a.prompt.text,
              answer: a.answer,
            })),
          },
        });
      }

      return loaded;
    },
  );

  if (source === "cache") {
    const verified: DiscoveryCandidate[] = [];
    for (const candidate of candidates) {
      if (!(await isBlocked(userId, candidate.userId))) {
        verified.push(candidate);
        if (verified.length >= limit) break;
      }
    }
    return verified;
  }

  return candidates.slice(0, limit);
}