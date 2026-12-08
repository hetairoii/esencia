export type Interest = string;
export type Answer = { id: string; prompt: string; answer: string };

export type Person = {
  id: string;
  alias: string;
  age: number;
  city: string;
  gender: string;
  relationshipType: string;
  bio: string;
  interests: Interest[];
  answers: Answer[];
  shade: 'copper' | 'violet' | 'sage' | 'rose' | 'blue' | 'gold';
  tagline: string;
  likesYou: boolean;
  lookingForGender?: string;
  preferredMinAge?: number;
  preferredMaxAge?: number;
  preferredCity?: string;
};

export type ProfileForm = {
  alias: string;
  city: string;
  gender: string;
  lookingForGender: string;
  relationshipType: string;
  bio: string;
  interests: string[];
  answers: { promptId: string; answer: string }[];
};

export type Preferences = {
  minAge: number;
  maxAge: number;
  city: string;
  lookingForGender: string;
};

export type ExperienceUser = {
  id: string;
  email: string;
  birthDate: string;
  profile: ProfileForm;
  preferences: Preferences;
  onboardingComplete: boolean;
};

export type Match = {
  id: string;
  personId: string;
  createdAt: string;
  prompt: string;
  unreadCount?: number;
};

export type ChatMessage = {
  id: string;
  matchId: string;
  from: string;
  text: string;
  at: string;
  read: boolean;
};

export type Reaction = { personId: string; type: 'LIKE' | 'PASS'; answerId?: string; comment?: string };
export type Report = { personId: string; reason: string; details: string; createdAt: string };
export type Toast = { id: number; title: string; detail?: string; kind?: 'success' | 'info' | 'warning' };
export type ExperienceStore = {
  user: ExperienceUser | null;
  account: ExperienceUser | null;
  credential: { email: string; salt: string; verifier: string } | null;
  reactions: Reaction[];
  matches: Match[];
  messages: ChatMessage[];
  blockedIds: string[];
  reports: Report[];
  discoveryPaused: boolean;
  notificationsEnabled: boolean;
};
