/** Tipos derivados de los handlers reales del backend Esencia (commit 33f9b2d). */
export interface AuthUser { id: string; email: string }
export interface AuthResponse { accessToken: string; user: AuthUser }
export interface ApiInterest { id: string; name: string }
export interface ApiPrompt { id: string; text: string }
export interface ApiAnswer { id: string; promptId: string; promptText: string; answer: string; createdAt?: string }
export interface ApiProfile {
  id: string; alias: string; city: string; gender: string; lookingForGender: string;
  relationshipType: string; bio: string; isDiscoverable: boolean; updatedAt: string;
  interests: ApiInterest[]; answers: ApiAnswer[];
}
export interface ApiPreference { id?: string; minAge: number; maxAge: number; city: string; lookingForGender: string }
export interface MeResponse { id: string; email: string; birthDate: string; createdAt: string; profile: ApiProfile | null; preference: ApiPreference | null }
export interface DiscoveryCandidate {
  userId: string;
  profile: {
    id: string; alias: string; age: number; city: string; gender: string;
    relationshipType: string; bio: string; interests: ApiInterest[];
    answers: { id: string; promptId: string; promptText: string; answer: string }[];
  };
}
export interface ApiMessage { id: string; matchId: string; senderId: string; body: string; createdAt: string; readAt?: string | null }
export interface ApiMatch {
  matchId: string; userId: string; alias: string; createdAt: string;
  lastMessage: ApiMessage | null; unreadCount: number;
}
export interface MatchCreated { matchId: string; userId: string }
export interface ApiErrorBody { error?: { code?: string; message?: string; details?: unknown }; message?: string }