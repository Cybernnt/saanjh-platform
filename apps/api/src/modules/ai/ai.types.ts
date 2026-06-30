export type ProfileCoachInput = {
  bio: string;
  city?: string;
  fullName?: string;
  interests: string[];
  intent?: string;
  occupation?: string;
  promptAnswer?: string;
};

export type ProfileCoachResponse = {
  highlights: string[];
  polishedBio: string;
  provider: "cloudflare-worker" | "local-fallback";
  suggestions: string[];
};

export type ConversationStarterInput = {
  about?: string;
  fullName: string;
  interests: string[];
  intent?: string;
  occupation?: string;
};

export type ConversationStarterResponse = {
  openers: string[];
  provider: "cloudflare-worker" | "local-fallback";
  suggestions: string[];
  tone: string;
};

export type AiUsageResponse = {
  byFeature: {
    conversationStarter: number;
    profileCoach: number;
  };
  recent: Array<{
    createdAt: string;
    feature: "profile-coach" | "conversation-starter";
    id: string;
    promptSummary: string;
  }>;
  totalRequests: number;
};
