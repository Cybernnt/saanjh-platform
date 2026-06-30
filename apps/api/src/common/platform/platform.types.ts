export type AppUserRole = "admin" | "member";
export type AuthProvider = "local" | "supabase";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export type VerificationReviewState =
  | "Submitted"
  | "Under review"
  | "Review later"
  | "Approved"
  | "Rejected";

export type MatchActionState = "pending" | "interested" | "maybe_later" | "passed";

export type ReportSeverity = "Low" | "Medium" | "High" | "Critical";

export type ReportStatus = "Open" | "In review" | "Resolved";

export type ConversationStatus = "active" | "blocked";

export type PromptAnswer = {
  question: string;
  answer: string;
};

export type ProfilePreferences = {
  preferredCities: string[];
  preferredIntents: string[];
  ageMin: number;
  ageMax: number;
};

export type AppUser = {
  id: string;
  role: AppUserRole;
  authProvider: AuthProvider;
  externalAuthId: string | null;
  fullName: string;
  age: number;
  city: string;
  state: string;
  email: string;
  phoneNumber: string;
  occupation: string;
  education: string;
  verificationStatus: VerificationStatus;
  status: "active" | "blocked";
  isProfileComplete: boolean;
  visualKey: string;
  createdAt: string;
  lastActiveAt: string;
  blockedUserIds: string[];
};

export type UserProfile = {
  userId: string;
  bio: string;
  intent: string;
  city: string;
  state: string;
  education: string;
  occupation: string;
  interests: string[];
  prompts: PromptAnswer[];
  height: string;
  religion: string;
  languages: string[];
  diet: string;
  trustSignals: string[];
  photoSlots: string[];
  visualKey: string;
  qualityScore: number;
  preferences: ProfilePreferences;
};

export type VerificationCase = {
  id: string;
  userId: string;
  selfieDataUrl: string | null;
  consentAccepted: boolean;
  createdAt: string;
  updatedAt: string;
  reviewState: VerificationReviewState;
  reviewerName: string | null;
  reviewerNote: string | null;
};

export type MatchRecommendation = {
  id: string;
  userId: string;
  candidateUserId: string;
  compatibilityScore: number;
  reasons: string[];
  createdAt: string;
  state: MatchActionState;
  spotlight: boolean;
};

export type Conversation = {
  id: string;
  participantIds: string[];
  status: ConversationStatus;
  createdAt: string;
  updatedAt: string;
  blockedByUserId: string | null;
};

export type ConversationMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readByUserIds: string[];
};

export type UserReport = {
  id: string;
  reporterUserId: string;
  reportedUserId: string;
  conversationId: string | null;
  reason: string;
  detail: string;
  severity: ReportSeverity;
  status: ReportStatus;
  assignee: string;
  createdAt: string;
  updatedAt: string;
};

export type UserNotification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
};

export type AppSession = {
  token: string;
  userId: string;
  createdAt: string;
};

export type AIUsageLog = {
  id: string;
  userId: string;
  feature: "profile-coach" | "conversation-starter";
  promptSummary: string;
  createdAt: string;
};

export type AdminAuditLog = {
  id: string;
  actorName: string;
  action: string;
  subjectId: string;
  note: string;
  createdAt: string;
};

export type PlatformStore = {
  users: AppUser[];
  profiles: UserProfile[];
  verificationCases: VerificationCase[];
  recommendations: MatchRecommendation[];
  conversations: Conversation[];
  messages: ConversationMessage[];
  reports: UserReport[];
  notifications: UserNotification[];
  sessions: AppSession[];
  aiUsageLogs: AIUsageLog[];
  adminAuditLogs: AdminAuditLog[];
};
