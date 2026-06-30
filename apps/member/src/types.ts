export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";

export type SessionStep = "profile" | "verification" | "main";

export type MatchActionState =
  | "pending"
  | "interested"
  | "maybe_later"
  | "passed";

export type ReportStatus = "Open" | "In review" | "Resolved";

export type PromptAnswer = {
  question: string;
  answer: string;
};

export type SessionSnapshot = {
  sessionToken: string;
  user: {
    age: number;
    city: string;
    email: string;
    fullName: string;
    occupation: string;
    verificationStatus: VerificationStatus;
    visualKey: string;
  };
  workflow: {
    hasConversations: boolean;
    nextStep: SessionStep;
    profileComplete: boolean;
    qualityScore: number;
  };
};

export type CurrentUserResponse = {
  notificationsUnread: number;
  user: {
    age: number;
    city: string;
    email: string;
    fullName: string;
    occupation: string;
    verificationStatus: VerificationStatus;
  };
  workflow: {
    nextStep: SessionStep;
    profileComplete: boolean;
    qualityScore: number;
    verificationStatus: VerificationStatus;
  };
};

export type NotificationItem = {
  body: string;
  createdAt: string;
  id: string;
  read: boolean;
  title: string;
  type: string;
};

export type NotificationsResponse = {
  items: NotificationItem[];
};

export type ProfilePreferences = {
  ageMax: number;
  ageMin: number;
  preferredCities: string[];
  preferredIntents: string[];
};

export type MyProfileResponse = {
  age: number;
  bio: string;
  city: string;
  diet: string;
  education: string;
  fullName: string;
  height: string;
  interests: string[];
  intent: string;
  languages: string[];
  occupation: string;
  photoSlots: string[];
  preferences: ProfilePreferences;
  prompts: PromptAnswer[];
  qualityScore: number;
  religion: string;
  state: string;
  trustSignals: string[];
  verificationStatus: VerificationStatus;
  visualKey: string;
};

export type ProfileUpdatePayload = Partial<{
  age: number;
  ageMax: number;
  ageMin: number;
  bio: string;
  city: string;
  diet: string;
  education: string;
  fullName: string;
  height: string;
  intent: string;
  interests: string[];
  languages: string[];
  occupation: string;
  preferredCities: string[];
  preferredIntents: string[];
  prompts: PromptAnswer[];
  religion: string;
  state: string;
}>;

export type UpdateProfileResponse = {
  profile: MyProfileResponse;
  workflow: {
    nextStep: SessionStep;
    profileComplete: boolean;
  };
};

export type VerificationHelperPoint = {
  copy: string;
  title: string;
};

export type VerificationSnapshot = {
  helperPoints: VerificationHelperPoint[];
  latestCase: null | {
    createdAt: string;
    reviewState: string;
    reviewerNote: string | null;
  };
  status: VerificationStatus;
};

export type MatchCard = {
  age: number;
  candidateUserId: string;
  city: string;
  compatibilityScore: number;
  fullName: string;
  interests: string[];
  intent: string;
  occupation: string;
  reasons: string[];
  recommendationId: string;
  state: MatchActionState;
  verificationStatus: VerificationStatus;
  viewerCompatibility: number;
  visualKey: string;
};

export type DailyMatchesResponse = {
  refreshedAt: string;
  spotlight: MatchCard | null;
  upNext: MatchCard[];
};

export type MemberProfileResponse = {
  about: string;
  age: number;
  city: string;
  compatibilityScore: number;
  diet: string;
  education: string;
  fullName: string;
  height: string;
  interests: string[];
  intent: string;
  languages: string[];
  occupation: string;
  photoSlots: string[];
  prompts: PromptAnswer[];
  religion: string;
  state: string;
  trustSignals: string[];
  userId: string;
  verificationStatus: VerificationStatus;
  visualKey: string;
};

export type ConversationPreview = {
  conversationId: string;
  fullName: string;
  memberId: string;
  occupation: string;
  preview: string;
  timestampLabel: string;
  unreadCount: number;
  verificationStatus: VerificationStatus;
  visualKey: string;
};

export type ConversationsResponse = {
  introCard: {
    copy: string;
    title: string;
  };
  items: ConversationPreview[];
};

export type ConversationDetailResponse = {
  conversation: {
    conversationId: string;
    member: {
      fullName: string;
      online: boolean;
      userId: string;
      verificationStatus: VerificationStatus;
      visualKey: string;
    };
  };
  messages: Array<{
    author: "me" | "them" | "system";
    body: string;
    id: string;
    timeLabel: string;
  }>;
  suggestion: string;
};

export type ReportDecisionResponse = {
  report: {
    createdAt: string;
    id: string;
    status: ReportStatus;
  };
};

export type BlockResponse = {
  blockedUserId: string;
  status: "blocked";
};

export type ProfileCoachResponse = {
  highlights: string[];
  polishedBio: string;
  provider?: "cloudflare-worker" | "local-fallback";
  suggestions: string[];
};

export type RootTab = "for-you" | "matches" | "chats" | "profile";
