
import {
  apiRequest,
  publicRequest,
  setAccessToken,
} from './client';

import type {
  ApiInterest,
  ApiMatch,
  ApiMessage,
  ApiPreference,
  ApiProfile,
  ApiPrompt,
  AuthResponse,
  DiscoveryCandidate,
  MeResponse,
} from './contracts';

const json = (value: unknown) => JSON.stringify(value);

/**
 * NUEVO:
 * Tipo de dato que devuelve GET /api/v1/blocks.
 */
export interface ApiBlockedAccount {
  userId: string;
  alias: string;
  blockedAt: string;
}

export const authApi = {
  register: async (
    email: string,
    password: string,
    birthDate: string,
  ) => {
    const session = await publicRequest<AuthResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: json({ email, password, birthDate }),
      },
    );

    setAccessToken(session.accessToken);
    return session;
  },

  login: async (email: string, password: string) => {
    const session = await publicRequest<AuthResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: json({ email, password }),
      },
    );

    setAccessToken(session.accessToken);
    return session;
  },

  logout: async () => {
    await publicRequest<void>('/auth/logout', {
      method: 'POST',
    });

    setAccessToken(null);
  },
};

export const profileApi = {
  me: () => apiRequest<MeResponse>('/users/me'),

  interests: async () =>
    (
      await publicRequest<{ interests: ApiInterest[] }>(
        '/interests',
      )
    ).interests,

  prompts: () =>
    publicRequest<ApiPrompt[]>('/prompts'),

  saveProfile: (input: {
    alias: string;
    city: string;
    gender: string;
    lookingForGender: string;
    relationshipType: string;
    bio: string;
    interestIds: string[];
  }) =>
    apiRequest<{ profile: ApiProfile }>(
      '/users/me/profile',
      {
        method: 'PUT',
        body: json(input),
      },
    ),

  savePreferences: (
    input: Omit<ApiPreference, 'id'>,
  ) =>
    apiRequest<{
      preference: ApiPreference;
      isDiscoverable: boolean;
    }>('/users/me/preferences', {
      method: 'PUT',
      body: json(input),
    }),

  saveAnswers: (
    answers: {
      promptId: string;
      answer: string;
    }[],
  ) =>
    apiRequest<{ isDiscoverable: boolean }>(
      '/users/me/profile/answers',
      {
        method: 'PUT',
        body: json({ answers }),
      },
    ),

  delete: () =>
    apiRequest<void>('/users/me', {
      method: 'DELETE',
    }),
};

export const connectionsApi = {
  feed: async () =>
    (
      await apiRequest<{
        profiles: DiscoveryCandidate[];
      }>('/discovery/feed')
    ).profiles,

  react: (input: {
    toUserId: string;
    type: 'LIKE' | 'PASS';
    answerId?: string;
    comment?: string;
  }) =>
    apiRequest<
      | { match: false }
      | { match: true; matchId: string }
    >('/likes', {
      method: 'POST',
      body: json(input),
    }),

  matches: async () =>
    (
      await apiRequest<{
        matches: ApiMatch[];
      }>('/matches')
    ).matches,

  messages: (matchId: string, cursor?: string) =>
    apiRequest<{
      messages: ApiMessage[];
      nextCursor: string | null;
    }>(
      `/matches/${encodeURIComponent(matchId)}/messages?limit=100${
        cursor
          ? `&cursor=${encodeURIComponent(cursor)}`
          : ''
      }`,
    ),

  readMessages: (matchId: string) =>
    apiRequest<void>(
      `/matches/${encodeURIComponent(matchId)}/messages/read`,
      { method: 'POST' },
    ),

  /**
   * NUEVO:
   * Solicita la lista persistente de bloqueados.
   */
  blockedAccounts: async () =>
    (
      await apiRequest<{
        blocks: ApiBlockedAccount[];
      }>('/blocks')
    ).blocks,

  block: (userId: string) =>
    apiRequest<void>('/blocks', {
      method: 'POST',
      body: json({ userId }),
    }),

  unblock: (userId: string) =>
    apiRequest<void>(
      `/blocks/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    ),

  report: (
    userId: string,
    reason: string,
    details: string,
  ) =>
    apiRequest<void>('/reports', {
      method: 'POST',
      body: json({ userId, reason, details }),
    }),
};
