import { readFile } from "node:fs/promises";
import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  DatabaseService,
  PLATFORM_STATE_TABLE,
} from "../database/database.service";
import { createSeedStore } from "./platform.seed";
import type {
  AdminAuditLog,
  AIUsageLog,
  AppSession,
  AppUser,
  Conversation,
  ConversationMessage,
  MatchActionState,
  MatchRecommendation,
  PlatformStore,
  ReportSeverity,
  ReportStatus,
  UserNotification,
  UserProfile,
  UserReport,
  VerificationCase,
  VerificationReviewState,
  VerificationStatus,
} from "./platform.types";

type ExternalIdentityPayload = {
  provider: "supabase";
  externalAuthId: string;
  email?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
};

type ProfileUpdatePayload = Partial<{
  fullName: string;
  age: number;
  bio: string;
  city: string;
  state: string;
  education: string;
  occupation: string;
  intent: string;
  interests: string[];
  prompts: { question: string; answer: string }[];
  height: string;
  religion: string;
  languages: string[];
  diet: string;
  preferredCities: string[];
  preferredIntents: string[];
  ageMin: number;
  ageMax: number;
}>;

type VerificationSubmitPayload = {
  consentAccepted?: boolean;
  selfieDataUrl?: string | null;
};

type MatchActionPayload = {
  action: MatchActionState;
  recommendationId: string;
};

type SendMessagePayload = {
  body: string;
};

type ReportPayload = {
  blockAfterReport?: boolean;
  conversationId?: string | null;
  detail?: string;
  reason: string;
  reportedUserId: string;
};

type AdminVerificationDecision = {
  decision: "Approved" | "Rejected" | "Review later" | "Under review";
  reviewerName?: string;
  reviewerNote?: string;
};

type AdminReportDecision = {
  assignee?: string;
  note?: string;
  status: ReportStatus;
};

type ProfileCoachInput = {
  bio: string;
  city?: string;
  fullName?: string;
  interests: string[];
  intent?: string;
  occupation?: string;
  promptAnswer?: string;
};

type ProfileCoachResponse = {
  highlights: string[];
  polishedBio: string;
  suggestions: string[];
};

type ConversationStarterInput = {
  about?: string;
  fullName: string;
  interests: string[];
  intent?: string;
  occupation?: string;
};

const LOCAL_USER_EMAIL_DOMAIN = "@users.saanjh.local";
const LOCAL_PLACEHOLDER_PHONE_NUMBER = "+91 9000000999";
const DEFAULT_MEMBER_MIN_AGE_PREFERENCE = 21;
const DEFAULT_MEMBER_MAX_AGE_PREFERENCE = 99;
const LEGACY_PLACEHOLDER_FULL_NAME = "SAANJH member";
const LEGACY_PLACEHOLDER_CITY = "Bengaluru";
const LEGACY_PLACEHOLDER_STATE = "Karnataka";
const LEGACY_PLACEHOLDER_USER_OCCUPATION = "Tell us a little more";
const LEGACY_PLACEHOLDER_EDUCATION = "Select your education";
const LEGACY_PLACEHOLDER_PROFILE_OCCUPATION = "Select your occupation";
const LEGACY_PLACEHOLDER_INTENT = "Life Partner";
const LEGACY_PLACEHOLDER_INTERESTS = ["Travel", "Reading", "Music"] as const;
const LEGACY_PLACEHOLDER_LANGUAGES = ["English", "Hindi"] as const;
const LEGACY_PLACEHOLDER_TRUST_SIGNALS = ["Verified account"] as const;
const LEGACY_PLACEHOLDER_PREFERRED_CITIES = ["Bengaluru", "Mumbai", "Pune"] as const;
const LEGACY_PLACEHOLDER_PREFERRED_INTENTS = [
  "Life Partner",
  "Serious Relationship",
] as const;

type ConversationStarterResponse = {
  openers: string[];
  suggestions: string[];
  tone: string;
};

type PublicProfileView = {
  about: string;
  age: number;
  city: string;
  diet: string;
  education: string;
  fullName: string;
  height: string;
  interests: string[];
  languages: string[];
  occupation: string;
  photoSlots: string[];
  religion: string;
  state: string;
  trustSignals: string[];
  userId: string;
  verificationStatus: VerificationStatus;
  visualKey: string;
  prompts: { question: string; answer: string }[];
  intent: string;
};

@Injectable()
export class PlatformDataService implements OnModuleInit {
  private readonly logger = new Logger(PlatformDataService.name);
  private readonly storePath: string;
  private store: PlatformStore = createSeedStore();

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {
    this.storePath =
      this.configService.get<string>("app.platformStorePath") ??
      "storage/platform.store.json";
  }

  async onModuleInit() {
    await this.databaseService.ensurePlatformTables();
    await this.loadStore();
  }

  async createSupabaseSession(payload: ExternalIdentityPayload) {
    let user = this.findUserByExternalIdentity(payload.provider, payload.externalAuthId);

    if (!user) {
      user = this.findUserByEmailOrPhone(payload.email, payload.phoneNumber);
    }

    if (!user) {
      user = this.createMemberFromExternalIdentity(payload);
    } else {
      user = this.linkExternalIdentity(user, payload);
    }

    return this.createSessionForUser(user.id);
  }

  getSessionSnapshot(token: string) {
    return this.buildSessionSnapshot(token);
  }

  async logout(token: string) {
    this.store.sessions = this.store.sessions.filter((session) => session.token !== token);
    await this.persistStore();

    return {
      status: "signed_out",
    };
  }

  getCurrentUser(token: string) {
    const user = this.getUserFromToken(token);
    const profile = this.getProfileRecord(user.id);
    const notifications = this.getNotificationsForUser(user.id);

    return {
      notificationsUnread: notifications.filter((item) => !item.read).length,
      user: {
        age: user.age,
        city: user.city,
        email: user.email,
        fullName: user.fullName,
        occupation: user.occupation,
        verificationStatus: user.verificationStatus,
      },
      workflow: {
        nextStep: this.getNextStep(user),
        profileComplete: user.isProfileComplete,
        qualityScore: profile.qualityScore,
        verificationStatus: user.verificationStatus,
      },
    };
  }

  getNotifications(token: string) {
    const user = this.getUserFromToken(token);
    const notifications = this.getNotificationsForUser(user.id);

    return {
      items: notifications.map((item) => ({
        body: item.body,
        createdAt: item.createdAt,
        id: item.id,
        read: item.read,
        title: item.title,
        type: item.type,
      })),
    };
  }

  getMyProfile(token: string) {
    const user = this.getUserFromToken(token);
    const profile = this.getProfileRecord(user.id);

    return {
      age: user.age,
      city: user.city,
      diet: profile.diet,
      education: profile.education,
      fullName: user.fullName,
      height: profile.height,
      interests: profile.interests,
      languages: profile.languages,
      occupation: profile.occupation,
      preferences: profile.preferences,
      prompts: profile.prompts,
      qualityScore: profile.qualityScore,
      religion: profile.religion,
      state: profile.state,
      trustSignals: profile.trustSignals,
      verificationStatus: user.verificationStatus,
      visualKey: profile.visualKey,
      bio: profile.bio,
      intent: profile.intent,
      photoSlots: profile.photoSlots,
    };
  }

  async updateMyProfile(token: string, payload: ProfileUpdatePayload) {
    const user = this.getUserFromToken(token);
    const profile = this.getProfileRecord(user.id);
    const nextInterests =
      "interests" in payload
        ? this.normalizeFilledValues(payload.interests ?? [])
        : profile.interests;
    const nextLanguages =
      "languages" in payload
        ? this.normalizeFilledValues(payload.languages ?? [])
        : profile.languages;
    const nextPreferredCities =
      "preferredCities" in payload
        ? this.normalizeFilledValues(payload.preferredCities ?? [])
        : profile.preferences.preferredCities;
    const nextPreferredIntents =
      "preferredIntents" in payload
        ? this.normalizeFilledValues(payload.preferredIntents ?? [])
        : profile.preferences.preferredIntents;
    const nextPrompts =
      "prompts" in payload && payload.prompts
        ? payload.prompts.map((prompt) => ({
            answer: prompt.answer.trim(),
            question: prompt.question.trim(),
          }))
        : profile.prompts;

    const mergedProfile: UserProfile = {
      ...profile,
      bio: payload.bio?.trim() ?? profile.bio,
      city: payload.city?.trim() ?? profile.city,
      state: payload.state?.trim() ?? profile.state,
      diet: payload.diet?.trim() ?? profile.diet,
      education: payload.education?.trim() ?? profile.education,
      height: payload.height?.trim() ?? profile.height,
      intent: payload.intent?.trim() ?? profile.intent,
      interests: nextInterests,
      languages: nextLanguages,
      occupation: payload.occupation?.trim() ?? profile.occupation,
      photoSlots: profile.photoSlots,
      prompts: nextPrompts,
      religion: payload.religion?.trim() ?? profile.religion,
      trustSignals: profile.trustSignals,
      userId: profile.userId,
      visualKey: profile.visualKey,
      qualityScore: profile.qualityScore,
      preferences: {
        ageMax: payload.ageMax ?? profile.preferences.ageMax,
        ageMin: payload.ageMin ?? profile.preferences.ageMin,
        preferredCities: nextPreferredCities,
        preferredIntents: nextPreferredIntents,
      },
    };

    mergedProfile.qualityScore = this.computeProfileQuality(mergedProfile);

    const mergedUser: AppUser = {
      ...user,
      age: payload.age ?? user.age,
      city: payload.city?.trim() ?? user.city,
      education: payload.education?.trim() ?? user.education,
      fullName: payload.fullName?.trim() ?? user.fullName,
      occupation: payload.occupation?.trim() ?? user.occupation,
      state: payload.state?.trim() ?? user.state,
      isProfileComplete: mergedProfile.qualityScore >= 68,
    };

    this.store.users = this.store.users.map((item) =>
      item.id === mergedUser.id ? mergedUser : item,
    );
    this.store.profiles = this.store.profiles.map((item) =>
      item.userId === mergedProfile.userId ? mergedProfile : item,
    );

    await this.persistStore();

    return {
      profile: this.getMyProfile(token),
      workflow: {
        nextStep: this.getNextStep(mergedUser),
        profileComplete: mergedUser.isProfileComplete,
      },
    };
  }

  getMemberProfile(token: string, memberId: string) {
    this.getUserFromToken(token);

    return {
      ...this.buildPublicProfile(memberId),
      compatibilityScore: this.getCompatibilityScore(token, memberId),
    };
  }

  getVerificationSnapshot(token: string) {
    const user = this.getUserFromToken(token);
    const latestCase = this.getLatestVerificationCase(user.id);

    return {
      helperPoints: [
        {
          title: "Private & Secure",
          copy: "Your photos are encrypted and used only for verification.",
        },
        {
          title: "Visible only to our team",
          copy: "Our team reviews and deletes the verification image after review.",
        },
        {
          title: "Helps build trust",
          copy: "Verified members get more genuine and meaningful matches.",
        },
      ],
      latestCase:
        latestCase === null
          ? null
          : {
              createdAt: latestCase.createdAt,
              reviewState: latestCase.reviewState,
              reviewerNote: latestCase.reviewerNote,
            },
      status: user.verificationStatus,
    };
  }

  async submitVerification(token: string, payload: VerificationSubmitPayload) {
    const user = this.getUserFromToken(token);
    const latestCase = this.getLatestVerificationCase(user.id);
    const now = this.now();

    const nextCase: VerificationCase = latestCase
      ? {
          ...latestCase,
          consentAccepted: payload.consentAccepted ?? latestCase.consentAccepted,
          selfieDataUrl: payload.selfieDataUrl ?? latestCase.selfieDataUrl,
          updatedAt: now,
          reviewState: "Submitted",
          reviewerName: null,
          reviewerNote: null,
        }
      : {
          id: this.buildId("verify"),
          userId: user.id,
          consentAccepted: payload.consentAccepted ?? true,
          selfieDataUrl: payload.selfieDataUrl ?? null,
          createdAt: now,
          updatedAt: now,
          reviewState: "Submitted",
          reviewerName: null,
          reviewerNote: null,
        };

    this.store.verificationCases = [
      nextCase,
      ...this.store.verificationCases.filter((item) => item.id !== nextCase.id),
    ];
    this.store.users = this.store.users.map((item) =>
      item.id === user.id ? { ...item, verificationStatus: "pending" } : item,
    );
    this.pushNotification(user.id, "Verification submitted", "We will review it with care.");
    await this.persistStore();

    return this.getVerificationSnapshot(token);
  }

  getDailyMatches(token: string) {
    const user = this.getUserFromToken(token);
    this.refreshDailyRecommendations(user.id);

    const recommendations = this.store.recommendations.filter(
      (item) => item.userId === user.id && item.state !== "passed",
    );
    const spotlight = recommendations.find((item) => item.state === "pending") ?? null;
    const others = recommendations.filter((item) => item.id !== spotlight?.id);

    return {
      refreshedAt: this.now(),
      spotlight: spotlight ? this.buildMatchCard(token, spotlight) : null,
      upNext: others.map((item) => this.buildMatchCard(token, item)),
    };
  }

  getMatchCandidate(token: string, candidateUserId: string) {
    const user = this.getUserFromToken(token);
    const recommendation = this.store.recommendations.find(
      (item) => item.userId === user.id && item.candidateUserId === candidateUserId,
    );

    return {
      ...this.buildPublicProfile(candidateUserId),
      compatibilityScore:
        recommendation?.compatibilityScore ?? this.getCompatibilityScore(token, candidateUserId),
    };
  }

  async saveMatchAction(token: string, payload: MatchActionPayload) {
    const user = this.getUserFromToken(token);
    const recommendation = this.store.recommendations.find(
      (item) => item.id === payload.recommendationId && item.userId === user.id,
    );

    if (!recommendation) {
      throw new NotFoundException("That match could not be found.");
    }

    const nextRecommendation: MatchRecommendation = {
      ...recommendation,
      state: payload.action,
    };

    this.store.recommendations = this.store.recommendations.map((item) =>
      item.id === recommendation.id ? nextRecommendation : item,
    );

    let conversationId: string | null = null;

    if (payload.action === "interested") {
      const candidate = this.getUserById(recommendation.candidateUserId);
      const reciprocalRecommendation = this.store.recommendations.find(
        (item) =>
          item.userId === candidate.id &&
          item.candidateUserId === user.id &&
          item.state === "interested",
      );

      if (reciprocalRecommendation) {
        const conversation = this.ensureConversationBetween(user.id, candidate.id);
        conversationId = conversation.id;
        this.pushNotification(
          user.id,
          "Conversation unlocked",
          `You can now message ${candidate.fullName}.`,
        );
        this.pushNotification(
          candidate.id,
          "Conversation unlocked",
          `${user.fullName} is ready to chat.`,
        );
      } else {
        this.pushNotification(
          user.id,
          "Interest sent",
          `We'll let you know if ${candidate.fullName} feels the same.`,
        );
        this.pushNotification(
          candidate.id,
          "Someone is interested",
          `${user.fullName} expressed interest in your profile.`,
        );
      }
    }

    await this.persistStore();

    return {
      action: payload.action,
      conversationId,
      recommendation: this.buildMatchCard(token, nextRecommendation),
    };
  }

  getConversations(token: string) {
    const user = this.getUserFromToken(token);

    const conversations = this.store.conversations
      .filter((item) => item.participantIds.includes(user.id))
      .filter((item) => item.blockedByUserId !== user.id)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

    return {
      introCard: {
        title: "Mutual interest opens the door",
        copy: "Conversations start only after both members express interest.",
      },
      items: conversations.map((item) => this.buildConversationPreview(user.id, item)),
    };
  }

  getConversationDetail(token: string, conversationId: string) {
    const user = this.getUserFromToken(token);
    const conversation = this.getConversationForUser(user.id, conversationId);
    const otherUser = this.getOtherParticipant(user.id, conversation);
    const messages = this.store.messages
      .filter((item) => item.conversationId === conversation.id)
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

    return {
      conversation: {
        conversationId: conversation.id,
        member: {
          fullName: otherUser.fullName,
          online: true,
          userId: otherUser.id,
          verificationStatus: otherUser.verificationStatus,
          visualKey: otherUser.visualKey,
        },
      },
      messages: messages.map((message) => ({
        author:
          message.senderId === user.id
            ? "me"
            : message.senderId === "system"
              ? "system"
              : "them",
        body: message.body,
        id: message.id,
        timeLabel: this.formatTimeLabel(message.createdAt),
      })),
      suggestion: "Ask about a ritual, value, or place that matters to them.",
    };
  }

  async sendConversationMessage(
    token: string,
    conversationId: string,
    payload: SendMessagePayload,
  ) {
    const user = this.getUserFromToken(token);
    const conversation = this.getConversationForUser(user.id, conversationId);
    const now = this.now();
    const message: ConversationMessage = {
      id: this.buildId("msg"),
      conversationId: conversation.id,
      senderId: user.id,
      body: payload.body.trim(),
      createdAt: now,
      readByUserIds: [user.id],
    };

    this.store.messages.push(message);

    this.store.conversations = this.store.conversations.map((item) =>
      item.id === conversation.id ? { ...item, updatedAt: now } : item,
    );

    await this.persistStore();

    return this.getConversationDetail(token, conversationId);
  }

  async blockMember(token: string, memberId: string) {
    const user = this.getUserFromToken(token);
    const nextBlockedIds = Array.from(new Set([...user.blockedUserIds, memberId]));

    this.store.users = this.store.users.map((item) =>
      item.id === user.id ? { ...item, blockedUserIds: nextBlockedIds } : item,
    );
    this.store.conversations = this.store.conversations.map((conversation) => {
      const includesUsers =
        conversation.participantIds.includes(user.id) &&
        conversation.participantIds.includes(memberId);

      return includesUsers
        ? {
            ...conversation,
            blockedByUserId: user.id,
            status: "blocked",
            updatedAt: this.now(),
          }
        : conversation;
    });

    await this.persistStore();

    return {
      blockedUserId: memberId,
      status: "blocked",
    };
  }

  async createReport(token: string, payload: ReportPayload) {
    const user = this.getUserFromToken(token);
    const report: UserReport = {
      id: this.buildId("report"),
      reporterUserId: user.id,
      reportedUserId: payload.reportedUserId,
      conversationId: payload.conversationId ?? null,
      reason: payload.reason,
      detail: payload.detail?.trim() ?? "",
      severity: this.mapReasonToSeverity(payload.reason),
      status: "Open",
      assignee: "Meera N.",
      createdAt: this.now(),
      updatedAt: this.now(),
    };

    this.store.reports.unshift(report);

    if (payload.blockAfterReport) {
      await this.blockMember(token, payload.reportedUserId);
    }

    await this.persistStore();

    return {
      reportId: report.id,
      status: report.status,
    };
  }

  getAdminOverview() {
    const memberUsers = this.store.users.filter((user) => user.role === "member");
    const completeProfiles = memberUsers.filter((user) => user.isProfileComplete).length;
    const verifiedUsers = memberUsers.filter(
      (user) => user.verificationStatus === "verified",
    ).length;
    const activeConversations = this.store.conversations.filter(
      (conversation) => conversation.status === "active",
    ).length;
    const membersWithConversations = memberUsers.filter((user) =>
      this.store.conversations.some((conversation) =>
        conversation.participantIds.includes(user.id),
      ),
    ).length;
    const activeMembers = memberUsers.filter((user) => user.status === "active").length;
    const activeMembersLast7Days = this.countActiveMembersSince(7);
    const openReports = this.store.reports.filter((item) => item.status !== "Resolved").length;
    const pendingVerifications = this.store.verificationCases.filter(
      (item) =>
        item.reviewState === "Submitted" || item.reviewState === "Under review",
    ).length;
    const workerConfigured = Boolean(
      this.configService.get<string>("CLOUDFLARE_AI_WORKER_URL")?.trim(),
    );
    const signupSeries = this.buildDailyCounts(
      memberUsers.map((user) => user.createdAt),
      7,
    );
    const verificationSeries = this.buildDailyCounts(
      this.store.verificationCases
        .filter((item) => item.reviewState === "Approved")
        .map((item) => item.updatedAt),
      7,
    );
    const conversationSeries = this.buildDailyCounts(
      this.store.conversations.map((conversation) => conversation.createdAt),
      7,
    );
    const reportSeries = this.buildDailyCounts(
      this.store.reports.map((report) => report.createdAt),
      7,
    );

    return {
      timeframeLabel: "Last 7 days",
      header: {
        queueStatus: `${pendingVerifications} trust reviews in progress`,
        alertSummary: `${openReports} active trust cases need attention`,
      },
      metrics: [
        {
          label: "Profile completion rate",
          value: `${this.percentage(completeProfiles, memberUsers.length)}%`,
          delta: `${completeProfiles} fully completed member profiles`,
          tone: completeProfiles > 0 ? "success" : "warning",
        },
        {
          label: "Verification approval rate",
          value: `${this.percentage(verifiedUsers, memberUsers.length)}%`,
          delta: `${pendingVerifications} members still in the review queue`,
          tone: pendingVerifications > 0 ? "warning" : "success",
        },
        {
          label: "Conversation start rate",
          value: `${this.percentage(membersWithConversations, memberUsers.length)}%`,
          delta: `${activeConversations} active conversations across the network`,
          tone: activeConversations > 0 ? "success" : "warning",
        },
        {
          label: "Open trust cases",
          value: `${openReports}`,
          delta: `${this.store.reports.length} total reports filed`,
          tone: openReports > 0 ? "warning" : "success",
        },
        {
          label: "7-day activity",
          value: `${this.percentage(activeMembersLast7Days, memberUsers.length)}%`,
          delta: `${activeMembersLast7Days} members active in the past week`,
          tone: "success",
        },
        {
          label: "Active members",
          value: `${activeMembers}`,
          delta: `${memberUsers.length} registered members`,
          tone: "success",
        },
      ],
      trends: [
        {
          label: "7-day signups",
          value: `${signupSeries.reduce((sum, count) => sum + count, 0)}`,
          color: "#4d8f80",
          points: signupSeries,
        },
        {
          label: "Verification approvals",
          value: `${verificationSeries.reduce((sum, count) => sum + count, 0)}`,
          color: "#73a95f",
          points: verificationSeries,
        },
        {
          label: "Conversation starts",
          value: `${conversationSeries.reduce((sum, count) => sum + count, 0)}`,
          color: "#4b83d1",
          points: conversationSeries,
        },
        {
          label: "Reports filed",
          value: `${reportSeries.reduce((sum, count) => sum + count, 0)}`,
          color: "#d78352",
          points: reportSeries,
        },
      ],
      systemHealth: [
        { service: "API", status: "Operational", tone: "Healthy" },
        { service: "Supabase database", status: "Connected", tone: "Healthy" },
        { service: "Member app", status: "Operational", tone: "Healthy" },
        {
          service: "AI assist",
          status: workerConfigured ? "Cloudflare worker connected" : "Local fallback active",
          tone: workerConfigured ? "Healthy" : "Info",
        },
        {
          service: "Review queue",
          status: pendingVerifications > 0 || openReports > 0 ? "Needs attention" : "Operational",
          tone: pendingVerifications > 0 || openReports > 0 ? "Warning" : "Healthy",
        },
      ],
      alerts: [
        {
          tone: "High",
          title: "Open trust cases need review",
          meta: `${this.store.reports.filter((item) => item.status === "Open").length} open report cases`,
        },
        {
          tone: "Medium",
          title: "Pending verification queue",
          meta: `${pendingVerifications} members waiting for review`,
        },
        {
          tone: "Info",
          title: "Matching runs on live member data",
          meta: `${memberUsers.filter((user) => user.isProfileComplete).length} profiles are eligible for discovery right now`,
        },
      ],
      lastUpdatedAt: this.now(),
    };
  }

  getAdminUsers() {
    return {
      items: this.store.users
        .filter((user) => user.role === "member")
        .map((user) => {
          const profile = this.getProfileRecord(user.id);

          return {
            age: user.age,
            city: `${user.city}, ${user.state}`,
            fullName: user.fullName,
            id: user.id,
            intent: profile.intent,
            occupation: user.occupation,
            profileComplete: user.isProfileComplete,
            qualityScore: profile.qualityScore,
            status: user.status,
            verificationStatus: user.verificationStatus,
            visualKey: user.visualKey,
          };
        }),
      lastUpdatedAt: this.now(),
    };
  }

  getAdminVerificationQueue() {
    return {
      cases: this.store.verificationCases
        .slice()
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .map((item) => {
          const user = this.getUserById(item.userId);

          return {
            age: user.age,
            city: `${user.city}, ${user.state}`,
            memberId: user.id.toUpperCase(),
            name: user.fullName,
            reviewState: item.reviewState,
            reviewerNote: item.reviewerNote,
            submittedAt: this.relativeTimeLabel(item.createdAt),
            verificationCaseId: item.id,
            visualKey: user.visualKey,
          };
        }),
      lastUpdatedAt: this.now(),
    };
  }

  async reviewVerificationCase(caseId: string, payload: AdminVerificationDecision) {
    const verificationCase = this.store.verificationCases.find((item) => item.id === caseId);

    if (!verificationCase) {
      throw new NotFoundException("That verification case could not be found.");
    }

    const nextState: VerificationReviewState = payload.decision;
    const nextUserStatus: VerificationStatus =
      nextState === "Approved"
        ? "verified"
        : nextState === "Rejected"
          ? "rejected"
          : nextState === "Under review" || nextState === "Review later"
            ? "pending"
            : "pending";

    this.store.verificationCases = this.store.verificationCases.map((item) =>
      item.id === caseId
        ? {
            ...item,
            reviewState: nextState,
            reviewerName: payload.reviewerName ?? "Meera Nair",
            reviewerNote: payload.reviewerNote ?? null,
            updatedAt: this.now(),
          }
        : item,
    );

    this.store.users = this.store.users.map((item) =>
      item.id === verificationCase.userId
        ? { ...item, verificationStatus: nextUserStatus }
        : item,
    );
    this.recordAudit({
      action: "verification.reviewed",
      actorName: payload.reviewerName ?? "Meera Nair",
      note: payload.reviewerNote ?? nextState,
      subjectId: caseId,
    });
    this.pushNotification(
      verificationCase.userId,
      `Verification ${nextState.toLowerCase()}`,
      "Your trust status has been updated in SAANJH.",
    );
    await this.persistStore();

    return this.getAdminVerificationQueue();
  }

  getAdminReports() {
    return {
      guidance: {
        copy: "Be fair, consistent, and human. When in doubt, escalate before acting.",
        ctaLabel: "View guidelines",
        title: "Moderation guidelines",
      },
      rows: this.store.reports
        .slice()
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .map((report) => {
          const user = this.getUserById(report.reportedUserId);

          return {
            age: user.age,
            assignee: report.assignee,
            city: user.city,
            id: report.id,
            name: user.fullName,
            reason: report.reason,
            severity: report.severity,
            status: report.status,
          };
        }),
      lastUpdatedAt: this.now(),
    };
  }

  async updateAdminReport(reportId: string, payload: AdminReportDecision) {
    const report = this.store.reports.find((item) => item.id === reportId);

    if (!report) {
      throw new NotFoundException("That report could not be found.");
    }

    this.store.reports = this.store.reports.map((item) =>
      item.id === reportId
        ? {
            ...item,
            assignee: payload.assignee ?? item.assignee,
            status: payload.status,
            updatedAt: this.now(),
          }
        : item,
    );
    this.recordAudit({
      action: "report.updated",
      actorName: payload.assignee ?? report.assignee,
      note: payload.note ?? payload.status,
      subjectId: reportId,
    });
    await this.persistStore();

    return this.getAdminReports();
  }

  async createProfileCoaching(token: string, input: ProfileCoachInput) {
    const response = this.buildProfileCoachingFallback(input);
    await this.recordAiUsage(token, {
      feature: "profile-coach",
      promptSummary: `Bio ${input.bio.trim().length} chars, ${input.interests.length} interests`,
    });
    return response;
  }

  async createConversationStarters(token: string, input: ConversationStarterInput) {
    const response = this.buildConversationStarterFallback(input);
    await this.recordAiUsage(token, {
      feature: "conversation-starter",
      promptSummary: `Starter for ${input.fullName.trim() || "match"}`,
    });
    return response;
  }

  buildProfileCoachingFallback(input: ProfileCoachInput): ProfileCoachResponse {
    const specificInterest = input.interests[0]?.toLowerCase();
    const valueLine = input.intent
      ? `I'm here for a ${input.intent.toLowerCase()} built on trust and warmth.`
      : "I'm here to build something real with care, trust, and warmth.";
    const placeLine = input.city ? `Home base is ${input.city},` : "These days,";
    const promptLine = input.promptAnswer?.trim()
      ? `A calm weekend for me usually includes ${input.promptAnswer.trim().replace(/\.$/, "")}.`
      : "";
    const tailoredInterestLine = specificInterest
      ? `I feel most like myself when life includes a little ${specificInterest}.`
      : "I feel most like myself in simple moments, steady conversation, and thoughtful company.";
    const bioLead = input.bio.trim();
    const polishedBio = [bioLead, valueLine, placeLine, tailoredInterestLine, promptLine]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    return {
      highlights: [
        "Lead with what you want to build with the right person.",
        "Anchor your profile in one vivid habit, ritual, or weekend detail.",
        "Let your tone sound warm and personal instead of polished for everyone.",
      ],
      polishedBio:
        polishedBio.length > 0
          ? polishedBio
          : "Warm, grounded, and ready for something real. I value kindness, steady communication, and creating a life that feels peaceful, joyful, and intentional together.",
      suggestions: [
        "Keep one line that feels unmistakably like your real voice.",
        input.interests.length > 0
          ? `Name one moment connected to ${input.interests.slice(0, 2).join(" or ")} so your profile feels more lived-in.`
          : "Add one small routine or weekend detail so someone can picture life with you.",
        "End with the kind of connection or energy you hope to share.",
      ],
    };
  }

  buildConversationStarterFallback(
    input: ConversationStarterInput,
  ): ConversationStarterResponse {
    const sharedInterest = input.interests[0];
    const intentLine = input.intent?.toLowerCase() ?? "something meaningful";
    const name = input.fullName.trim() || "there";
    const occupation = input.occupation?.trim();
    const about = input.about?.trim();

    return {
      openers: [
        sharedInterest
          ? `Hi ${name}, I noticed ${sharedInterest.toLowerCase()} stood out for both of us. What does that usually look like in your week?`
          : `Hi ${name}, your profile felt calm and genuine. What kind of connection are you hoping to build here?`,
        occupation
          ? `Hey ${name}, ${occupation} sounds like it keeps life interesting. What do you enjoy most about it outside the resume version?`
          : `Hi ${name}, what part of your life feels most like home to you these days?`,
        about
          ? `Hi ${name}, I liked the warmth in your profile. What part of "${about.slice(0, 36)}${about.length > 36 ? "..." : ""}" feels most true to you right now?`
          : `Hi ${name}, when you're looking for ${intentLine}, what matters most to you in the early conversations?`,
      ],
      suggestions: [
        "Ask about something specific instead of sending a generic compliment.",
        "Keep the first message light, warm, and easy to reply to.",
        "Choose one question that opens the door to a real story.",
      ],
      tone: "warm, grounded, and curious",
    };
  }

  async recordAiUsage(
    token: string,
    input: {
      feature: AIUsageLog["feature"];
      promptSummary: string;
    },
  ) {
    const user = this.getUserFromToken(token);

    this.store.aiUsageLogs.unshift({
      id: this.buildId("ai"),
      userId: user.id,
      feature: input.feature,
      promptSummary: input.promptSummary,
      createdAt: this.now(),
    });
    await this.persistStore();
  }

  getAiUsageSummary(token: string) {
    const user = this.getUserFromToken(token);
    const logs = this.store.aiUsageLogs.filter((item) => item.userId === user.id);

    return {
      byFeature: {
        conversationStarter: logs.filter((item) => item.feature === "conversation-starter")
          .length,
        profileCoach: logs.filter((item) => item.feature === "profile-coach").length,
      },
      recent: logs.slice(0, 5).map((item) => ({
        createdAt: item.createdAt,
        feature: item.feature,
        id: item.id,
        promptSummary: item.promptSummary,
      })),
      totalRequests: logs.length,
    };
  }

  private async createSessionForUser(userId: string) {
    const existingSession = this.store.sessions.find(
      (storedSession) => storedSession.userId === userId,
    );

    if (existingSession) {
      this.store.sessions = [
        existingSession,
        ...this.store.sessions.filter(
          (storedSession) => storedSession.userId !== userId,
        ),
      ];
      this.store.users = this.store.users.map((item) =>
        item.id === userId ? { ...item, lastActiveAt: this.now() } : item,
      );
      await this.persistStore();

      return this.buildSessionSnapshot(existingSession.token);
    }

    const session: AppSession = {
      token: this.buildId("session"),
      userId,
      createdAt: this.now(),
    };

    this.store.sessions = this.store.sessions.filter(
      (existingSession) => existingSession.userId !== userId,
    );
    this.store.sessions.unshift(session);
    this.store.users = this.store.users.map((item) =>
      item.id === userId ? { ...item, lastActiveAt: this.now() } : item,
    );
    await this.persistStore();

    return this.buildSessionSnapshot(session.token);
  }

  private async loadStore() {
    const persistedStore = await this.readStoreFromDatabase();

    if (persistedStore) {
      const { changed, store } = this.sanitizeStore(persistedStore);
      this.store = store;

      if (changed) {
        await this.persistStore();
      }

      return;
    }

    const legacyStore = await this.readLegacyStoreFromDisk();
    const { changed, store } = this.sanitizeStore(legacyStore ?? createSeedStore());
    this.store = store;

    if (changed || !legacyStore) {
      await this.persistStore();
    }
  }

  private async persistStore() {
    await this.databaseService.query(
      `
        insert into ${PLATFORM_STATE_TABLE} (state_key, store, updated_at)
        values ('primary', $1::jsonb, timezone('utc', now()))
        on conflict (state_key)
        do update set
          store = excluded.store,
          updated_at = excluded.updated_at;
      `,
      [JSON.stringify(this.store)],
    );
  }

  private async readStoreFromDatabase() {
    const result = await this.databaseService.query<{ store: PlatformStore }>(
      `
        select store
        from ${PLATFORM_STATE_TABLE}
        where state_key = 'primary'
        limit 1;
      `,
    );

    const candidate = result.rows[0]?.store;
    return this.isValidStore(candidate) ? candidate : null;
  }

  private async readLegacyStoreFromDisk() {
    try {
      const fileContents = await readFile(this.storePath, "utf8");
      const parsedStore = JSON.parse(fileContents) as PlatformStore;
      return this.isValidStore(parsedStore) ? parsedStore : null;
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        this.logger.warn(
          `Could not read platform store at ${this.storePath}. Rebuilding from seed data.`,
        );
      }

      return null;
    }
  }

  private sanitizeStore(store: PlatformStore) {
    const profilesByUserId = new Map(
      store.profiles.map((profile) => [profile.userId, profile] as const),
    );
    const sanitizedProfilesByUserId = new Map<string, UserProfile>();
    const seedUserIds = new Set(
      store.users
        .filter((user) => user.id.startsWith("seed_"))
        .map((user) => user.id),
    );
    let users = store.users
      .filter((user) => !seedUserIds.has(user.id))
      .map((user) => {
        const rawAuthProvider = user.authProvider as string | undefined;
        const authProvider =
          typeof rawAuthProvider === "string" && rawAuthProvider !== "local_preview"
            ? user.authProvider
            : "local";
        const nextUser: AppUser = {
          ...user,
          authProvider,
          externalAuthId: user.externalAuthId ?? null,
          email: user.email.endsWith("@preview.saanjh")
            ? user.email.replace("@preview.saanjh", LOCAL_USER_EMAIL_DOMAIN)
            : user.email,
        };
        const profile = profilesByUserId.get(user.id);

        if (!profile) {
          return nextUser;
        }

        const sanitizedPair = this.sanitizeMemberProfile(nextUser, profile);
        sanitizedProfilesByUserId.set(profile.userId, sanitizedPair.profile);

        return sanitizedPair.user;
      });

    if (!users.some((user) => user.role === "admin")) {
      users = [...createSeedStore().users, ...users];
    }

    const allowedUserIds = new Set(users.map((user) => user.id));
    const profiles = store.profiles
      .filter((profile) => allowedUserIds.has(profile.userId))
      .map((profile) => sanitizedProfilesByUserId.get(profile.userId) ?? profile);
    const verificationCases = store.verificationCases.filter((item) =>
      allowedUserIds.has(item.userId),
    );
    const recommendations = store.recommendations.filter(
      (item) =>
        allowedUserIds.has(item.userId) &&
        allowedUserIds.has(item.candidateUserId) &&
        item.userId !== item.candidateUserId,
    );
    const conversations = store.conversations.filter(
      (conversation) =>
        conversation.participantIds.length >= 2 &&
        conversation.participantIds.every((participantId) =>
          allowedUserIds.has(participantId),
        ),
    );
    const conversationIds = new Set(conversations.map((conversation) => conversation.id));
    const messages = store.messages.filter(
      (message) =>
        conversationIds.has(message.conversationId) &&
        (message.senderId === "system" || allowedUserIds.has(message.senderId)),
    );
    const reports = store.reports.filter(
      (report) =>
        allowedUserIds.has(report.reporterUserId) &&
        allowedUserIds.has(report.reportedUserId) &&
        (report.conversationId === null || conversationIds.has(report.conversationId)),
    );
    const notifications = store.notifications.filter((item) =>
      allowedUserIds.has(item.userId),
    );
    const sessions = store.sessions.filter((session) => allowedUserIds.has(session.userId));
    const aiUsageLogs = store.aiUsageLogs.filter((log) => allowedUserIds.has(log.userId));

    const sanitizedStore: PlatformStore = {
      adminAuditLogs: store.adminAuditLogs,
      aiUsageLogs,
      conversations,
      messages,
      notifications,
      profiles,
      recommendations,
      reports,
      sessions,
      users,
      verificationCases,
    };

    const changed = JSON.stringify(sanitizedStore) !== JSON.stringify(store);

    return {
      changed,
      store: sanitizedStore,
    };
  }

  private sanitizeMemberProfile(user: AppUser, profile: UserProfile) {
    const usesLegacyPlaceholderProfile = this.isLegacyPlaceholderProfile(user, profile);
    const derivedTrustSignals = this.buildTrustSignals(user.email, user.phoneNumber);
    const normalizedTrustSignals = this.normalizeFilledValues(profile.trustSignals);

    const sanitizedProfile: UserProfile = {
      ...profile,
      bio: profile.bio.trim(),
      city:
        usesLegacyPlaceholderProfile && profile.city === LEGACY_PLACEHOLDER_CITY
          ? ""
          : profile.city.trim(),
      diet: profile.diet.trim(),
      education: this.isPlaceholderSelectValue(profile.education)
        ? ""
        : profile.education.trim(),
      height: profile.height.trim(),
      intent:
        usesLegacyPlaceholderProfile && profile.intent === LEGACY_PLACEHOLDER_INTENT
          ? ""
          : profile.intent.trim(),
      interests:
        usesLegacyPlaceholderProfile &&
        this.matchesExactly(profile.interests, LEGACY_PLACEHOLDER_INTERESTS)
          ? []
          : this.normalizeFilledValues(profile.interests),
      languages:
        usesLegacyPlaceholderProfile &&
        this.matchesExactly(profile.languages, LEGACY_PLACEHOLDER_LANGUAGES)
          ? []
          : this.normalizeFilledValues(profile.languages),
      occupation:
        profile.occupation === LEGACY_PLACEHOLDER_USER_OCCUPATION ||
        profile.occupation === LEGACY_PLACEHOLDER_PROFILE_OCCUPATION ||
        this.isPlaceholderSelectValue(profile.occupation)
          ? ""
          : profile.occupation.trim(),
      prompts: profile.prompts.map((prompt) => ({
        answer: prompt.answer.trim(),
        question: prompt.question.trim(),
      })),
      religion: profile.religion.trim(),
      state:
        usesLegacyPlaceholderProfile && profile.state === LEGACY_PLACEHOLDER_STATE
          ? ""
          : profile.state.trim(),
      trustSignals:
        this.matchesExactly(profile.trustSignals, LEGACY_PLACEHOLDER_TRUST_SIGNALS) ||
        normalizedTrustSignals.length === 0
          ? derivedTrustSignals
          : normalizedTrustSignals,
      preferences: {
        ageMax:
          usesLegacyPlaceholderProfile &&
          profile.preferences.ageMin === 26 &&
          profile.preferences.ageMax === 34
            ? DEFAULT_MEMBER_MAX_AGE_PREFERENCE
            : profile.preferences.ageMax,
        ageMin:
          usesLegacyPlaceholderProfile &&
          profile.preferences.ageMin === 26 &&
          profile.preferences.ageMax === 34
            ? DEFAULT_MEMBER_MIN_AGE_PREFERENCE
            : profile.preferences.ageMin,
        preferredCities:
          usesLegacyPlaceholderProfile &&
          this.matchesExactly(
            profile.preferences.preferredCities,
            LEGACY_PLACEHOLDER_PREFERRED_CITIES,
          )
            ? []
            : this.normalizeFilledValues(profile.preferences.preferredCities),
        preferredIntents:
          usesLegacyPlaceholderProfile &&
          this.matchesExactly(
            profile.preferences.preferredIntents,
            LEGACY_PLACEHOLDER_PREFERRED_INTENTS,
          )
            ? []
            : this.normalizeFilledValues(profile.preferences.preferredIntents),
      },
    };

    sanitizedProfile.qualityScore = this.computeProfileQuality(sanitizedProfile);

    const sanitizedUser: AppUser = {
      ...user,
      fullName:
        usesLegacyPlaceholderProfile && user.fullName === LEGACY_PLACEHOLDER_FULL_NAME
          ? ""
          : user.fullName.trim(),
      age: usesLegacyPlaceholderProfile && user.age === 28 ? 0 : user.age,
      city:
        usesLegacyPlaceholderProfile && user.city === LEGACY_PLACEHOLDER_CITY
          ? ""
          : user.city.trim(),
      education: this.isPlaceholderSelectValue(user.education)
        ? ""
        : user.education.trim(),
      occupation:
        user.occupation === LEGACY_PLACEHOLDER_USER_OCCUPATION ||
        this.isPlaceholderSelectValue(user.occupation)
          ? ""
          : user.occupation.trim(),
      state:
        usesLegacyPlaceholderProfile && user.state === LEGACY_PLACEHOLDER_STATE
          ? ""
          : user.state.trim(),
      isProfileComplete: sanitizedProfile.qualityScore >= 68,
    };

    return {
      profile: sanitizedProfile,
      user: sanitizedUser,
    };
  }

  private isLegacyPlaceholderProfile(user: AppUser, profile: UserProfile) {
    if (
      user.role !== "member" ||
      user.isProfileComplete ||
      profile.visualKey !== "new-member"
    ) {
      return false;
    }

    let markers = 0;

    if (user.fullName === LEGACY_PLACEHOLDER_FULL_NAME) {
      markers += 1;
    }

    if (user.age === 28) {
      markers += 1;
    }

    if (user.city === LEGACY_PLACEHOLDER_CITY) {
      markers += 1;
    }

    if (user.state === LEGACY_PLACEHOLDER_STATE) {
      markers += 1;
    }

    if (user.occupation === LEGACY_PLACEHOLDER_USER_OCCUPATION) {
      markers += 1;
    }

    if (user.education === LEGACY_PLACEHOLDER_EDUCATION) {
      markers += 1;
    }

    if (profile.intent === LEGACY_PLACEHOLDER_INTENT) {
      markers += 1;
    }

    if (this.matchesExactly(profile.interests, LEGACY_PLACEHOLDER_INTERESTS)) {
      markers += 1;
    }

    if (this.matchesExactly(profile.languages, LEGACY_PLACEHOLDER_LANGUAGES)) {
      markers += 1;
    }

    if (this.matchesExactly(profile.trustSignals, LEGACY_PLACEHOLDER_TRUST_SIGNALS)) {
      markers += 1;
    }

    if (
      this.matchesExactly(
        profile.preferences.preferredCities,
        LEGACY_PLACEHOLDER_PREFERRED_CITIES,
      )
    ) {
      markers += 1;
    }

    if (
      this.matchesExactly(
        profile.preferences.preferredIntents,
        LEGACY_PLACEHOLDER_PREFERRED_INTENTS,
      )
    ) {
      markers += 1;
    }

    if (profile.preferences.ageMin === 26 && profile.preferences.ageMax === 34) {
      markers += 1;
    }

    if (profile.qualityScore === 28) {
      markers += 1;
    }

    return markers >= 4;
  }

  private buildTrustSignals(email: string, phoneNumber: string) {
    const trustSignals: string[] = [];

    if (phoneNumber.trim() && phoneNumber !== LOCAL_PLACEHOLDER_PHONE_NUMBER) {
      trustSignals.push("Phone verified");
    }

    if (email.trim() && !email.endsWith(LOCAL_USER_EMAIL_DOMAIN)) {
      trustSignals.push("Email verified");
    }

    return trustSignals;
  }

  private isPlaceholderSelectValue(value: string) {
    return value.startsWith("Select ");
  }

  private matchesExactly(values: string[], expected: readonly string[]) {
    return values.length === expected.length && values.every((value, index) => value === expected[index]);
  }

  private normalizeFilledValues(values: string[]) {
    return Array.from(
      new Set(values.map((value) => value.trim()).filter((value) => value.length > 0)),
    );
  }

  private buildDailyCounts(values: string[], days: number) {
    const counts = Array.from({ length: days }, () => 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    values.forEach((value) => {
      const date = new Date(value);
      date.setHours(0, 0, 0, 0);
      const dayOffset = Math.round((today.getTime() - date.getTime()) / 86_400_000);

      if (dayOffset >= 0 && dayOffset < days) {
        counts[days - dayOffset - 1] += 1;
      }
    });

    return counts;
  }

  private countActiveMembersSince(days: number) {
    const threshold = Date.now() - days * 86_400_000;

    return this.store.users.filter(
      (user) =>
        user.role === "member" && new Date(user.lastActiveAt).getTime() >= threshold,
    ).length;
  }

  private isValidStore(candidate: unknown): candidate is PlatformStore {
    if (!candidate || typeof candidate !== "object") {
      return false;
    }

    const parsedStore = candidate as Partial<PlatformStore>;

    return (
      Array.isArray(parsedStore.users) &&
      Array.isArray(parsedStore.profiles) &&
      Array.isArray(parsedStore.verificationCases) &&
      Array.isArray(parsedStore.recommendations) &&
      Array.isArray(parsedStore.conversations) &&
      Array.isArray(parsedStore.messages) &&
      Array.isArray(parsedStore.reports) &&
      Array.isArray(parsedStore.notifications) &&
      Array.isArray(parsedStore.sessions) &&
      Array.isArray(parsedStore.aiUsageLogs) &&
      Array.isArray(parsedStore.adminAuditLogs) &&
      parsedStore.users.length > 0 &&
      parsedStore.profiles.length > 0
    );
  }

  private buildSessionSnapshot(token: string) {
    const user = this.getUserFromToken(token);
    const profile = this.getProfileRecord(user.id);
    const conversations = this.store.conversations.filter((item) =>
      item.participantIds.includes(user.id),
    );

    return {
      sessionToken: token,
      user: {
        age: user.age,
        city: user.city,
        email: user.email,
        fullName: user.fullName,
        occupation: user.occupation,
        verificationStatus: user.verificationStatus,
        visualKey: user.visualKey,
      },
      workflow: {
        hasConversations: conversations.length > 0,
        nextStep: this.getNextStep(user),
        profileComplete: user.isProfileComplete,
        qualityScore: profile.qualityScore,
      },
    };
  }

  private buildPublicProfile(memberId: string): PublicProfileView {
    const user = this.getUserById(memberId);
    const profile = this.getProfileRecord(memberId);

    return {
      about: profile.bio,
      age: user.age,
      city: user.city,
      diet: profile.diet,
      education: profile.education,
      fullName: user.fullName,
      height: profile.height,
      interests: profile.interests,
      languages: profile.languages,
      occupation: user.occupation,
      photoSlots: profile.photoSlots,
      prompts: profile.prompts,
      religion: profile.religion,
      state: user.state,
      trustSignals: profile.trustSignals,
      userId: user.id,
      verificationStatus: user.verificationStatus,
      visualKey: profile.visualKey,
      intent: profile.intent,
    };
  }

  private buildMatchCard(token: string, recommendation: MatchRecommendation) {
    const profile = this.buildPublicProfile(recommendation.candidateUserId);

    return {
      age: profile.age,
      candidateUserId: profile.userId,
      city: profile.city,
      compatibilityScore: recommendation.compatibilityScore,
      fullName: profile.fullName,
      interests: profile.interests,
      intent: profile.intent,
      occupation: profile.occupation,
      reasons: recommendation.reasons,
      recommendationId: recommendation.id,
      state: recommendation.state,
      verificationStatus: profile.verificationStatus,
      visualKey: profile.visualKey,
      viewerCompatibility: this.getCompatibilityScore(token, profile.userId),
    };
  }

  private buildConversationPreview(viewerId: string, conversation: Conversation) {
    const otherUser = this.getOtherParticipant(viewerId, conversation);
    const messages = this.store.messages
      .filter((item) => item.conversationId === conversation.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const lastMessage = messages[0];
    const unreadCount = messages.filter(
      (item) => item.senderId !== viewerId && !item.readByUserIds.includes(viewerId),
    ).length;

    return {
      conversationId: conversation.id,
      fullName: otherUser.fullName,
      memberId: otherUser.id,
      occupation: otherUser.occupation,
      preview: lastMessage?.body ?? "Start your conversation with care.",
      timestampLabel: lastMessage
        ? this.formatTimeLabel(lastMessage.createdAt)
        : "Now",
      unreadCount,
      verificationStatus: otherUser.verificationStatus,
      visualKey: otherUser.visualKey,
    };
  }

  private refreshDailyRecommendations(userId: string) {
    const user = this.getUserById(userId);
    const profile = this.getProfileRecord(userId);
    const existingRecommendations = this.store.recommendations.filter(
      (item) => item.userId === userId,
    );
    const existingByCandidateId = new Map(
      existingRecommendations.map((item) => [item.candidateUserId, item]),
    );
    const candidates = this.store.users
      .filter((candidate) => candidate.role === "member")
      .filter((candidate) => candidate.id !== userId)
      .filter((candidate) => candidate.status === "active")
      .filter((candidate) => candidate.isProfileComplete)
      .filter((candidate) => !user.blockedUserIds.includes(candidate.id))
      .filter((candidate) => !candidate.blockedUserIds.includes(userId))
      .map((candidate) => ({
        candidate,
        profile: this.getProfileRecord(candidate.id),
      }))
      .map(({ candidate, profile: candidateProfile }) => ({
        candidate,
        candidateProfile,
        score: this.computeCompatibilityScore(profile, candidateProfile, candidate),
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, 12);

    const nextRecommendations = candidates.map((item) => {
      const existingRecommendation = existingByCandidateId.get(item.candidate.id);

      return {
        id: existingRecommendation?.id ?? this.buildId("match"),
        userId,
        candidateUserId: item.candidate.id,
        compatibilityScore: item.score,
        reasons: this.buildCompatibilityReasons(
          profile,
          item.candidateProfile,
          item.candidate,
        ),
        createdAt: existingRecommendation?.createdAt ?? this.now(),
        state: existingRecommendation?.state ?? ("pending" as MatchActionState),
        spotlight: false,
      };
    });

    const activeCandidateIds = new Set(nextRecommendations.map((item) => item.candidateUserId));
    const preservedRecommendations = existingRecommendations.filter(
      (item) =>
        !activeCandidateIds.has(item.candidateUserId) &&
        item.state !== "passed" &&
        this.store.users.some(
          (candidate) =>
            candidate.id === item.candidateUserId &&
            candidate.role === "member" &&
            candidate.status === "active" &&
            !user.blockedUserIds.includes(candidate.id) &&
            !candidate.blockedUserIds.includes(userId),
        ),
    );

    const mergedRecommendations = [...nextRecommendations, ...preservedRecommendations].map(
      (item) => ({
        ...item,
        spotlight: false,
      }),
    );
    const spotlightRecommendation = mergedRecommendations.find(
      (item) => item.state === "pending",
    );
    const finalizedRecommendations = mergedRecommendations.map((item) => ({
      ...item,
      spotlight: spotlightRecommendation ? item.id === spotlightRecommendation.id : false,
    }));

    this.store.recommendations = [
      ...this.store.recommendations.filter((item) => item.userId !== userId),
      ...finalizedRecommendations,
    ];
  }

  private ensureConversationBetween(userId: string, candidateUserId: string) {
    const existingConversation = this.store.conversations.find((conversation) => {
      return (
        conversation.participantIds.includes(userId) &&
        conversation.participantIds.includes(candidateUserId)
      );
    });

    if (existingConversation) {
      return existingConversation;
    }

    const createdAt = this.now();
    const conversation: Conversation = {
      id: this.buildId("conversation"),
      participantIds: [userId, candidateUserId],
      status: "active",
      createdAt,
      updatedAt: createdAt,
      blockedByUserId: null,
    };

    this.store.conversations.unshift(conversation);

    return conversation;
  }


  private getNotificationsForUser(userId: string) {
    return this.store.notifications
      .filter((item) => item.userId === userId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  private pushNotification(userId: string, title: string, body: string) {
    const notification: UserNotification = {
      id: this.buildId("notify"),
      userId,
      title,
      body,
      type: "info",
      read: false,
      createdAt: this.now(),
    };

    this.store.notifications.unshift(notification);
  }

  private recordAudit(input: Omit<AdminAuditLog, "createdAt" | "id">) {
    this.store.adminAuditLogs.unshift({
      id: this.buildId("audit"),
      createdAt: this.now(),
      ...input,
    });
  }

  private getConversationForUser(userId: string, conversationId: string) {
    const conversation = this.store.conversations.find((item) => item.id === conversationId);

    if (!conversation || !conversation.participantIds.includes(userId)) {
      throw new NotFoundException("That conversation could not be found.");
    }

    if (conversation.blockedByUserId === userId) {
      throw new UnauthorizedException("This conversation has been blocked.");
    }

    return conversation;
  }

  private getOtherParticipant(userId: string, conversation: Conversation) {
    const otherUserId = conversation.participantIds.find((item) => item !== userId);

    if (!otherUserId) {
      throw new NotFoundException("Conversation participants are incomplete.");
    }

    return this.getUserById(otherUserId);
  }

  private findUserByExternalIdentity(
    provider: ExternalIdentityPayload["provider"],
    externalAuthId: string,
  ) {
    return this.store.users.find(
      (item) =>
        item.authProvider === provider && item.externalAuthId === externalAuthId,
    );
  }

  private findUserByEmailOrPhone(email?: string | null, phoneNumber?: string | null) {
    const normalizedEmail = email?.trim().toLowerCase() ?? null;
    const normalizedPhoneNumber = phoneNumber?.trim() ?? null;

    return this.store.users.find((item) => {
      if (normalizedEmail && item.email === normalizedEmail) {
        return true;
      }

      if (normalizedPhoneNumber && item.phoneNumber === normalizedPhoneNumber) {
        return true;
      }

      return false;
    });
  }

  private linkExternalIdentity(user: AppUser, payload: ExternalIdentityPayload) {
    const now = this.now();
    const resolvedFullName =
      payload.fullName?.trim() ||
      (user.fullName === LEGACY_PLACEHOLDER_FULL_NAME ? "" : user.fullName);
    const resolvedEmail =
      payload.email?.trim().toLowerCase() ||
      (user.email.endsWith(LOCAL_USER_EMAIL_DOMAIN) ? "" : user.email);
    const resolvedPhoneNumber =
      payload.phoneNumber?.trim() ||
      (user.phoneNumber === LOCAL_PLACEHOLDER_PHONE_NUMBER ? "" : user.phoneNumber);

    const nextUser: AppUser = {
      ...user,
      authProvider: payload.provider,
      externalAuthId: payload.externalAuthId,
      fullName: resolvedFullName || user.fullName,
      email: resolvedEmail || user.email,
      phoneNumber: resolvedPhoneNumber || user.phoneNumber,
      lastActiveAt: now,
    };

    this.store.users = this.store.users.map((item) =>
      item.id === user.id ? nextUser : item,
    );

    return nextUser;
  }

  private createMemberFromExternalIdentity(payload: ExternalIdentityPayload) {
    const now = this.now();
    const userId = this.buildId("user");
    const fullName = payload.fullName?.trim() || "";
    const email = payload.email?.trim().toLowerCase() || `${userId}${LOCAL_USER_EMAIL_DOMAIN}`;
    const phoneNumber = payload.phoneNumber?.trim() || LOCAL_PLACEHOLDER_PHONE_NUMBER;
    const trustSignals = this.buildTrustSignals(email, phoneNumber);

    const user: AppUser = {
      id: userId,
      role: "member",
      authProvider: payload.provider,
      externalAuthId: payload.externalAuthId,
      fullName,
      age: 0,
      city: "",
      state: "",
      email,
      phoneNumber,
      occupation: "",
      education: "",
      verificationStatus: "unverified",
      status: "active",
      isProfileComplete: false,
      visualKey: "new-member",
      createdAt: now,
      lastActiveAt: now,
      blockedUserIds: [],
    };

    const profile: UserProfile = {
      userId,
      bio: "",
      intent: "",
      city: "",
      state: "",
      education: "",
      occupation: "",
      interests: [],
      prompts: [
        {
          question: "What does a calm weekend look like for you?",
          answer: "",
        },
      ],
      height: "",
      religion: "",
      languages: [],
      diet: "",
      trustSignals,
      photoSlots: ["portrait", "gallery", "travel"],
      visualKey: "new-member",
      qualityScore: 30,
      preferences: {
        preferredCities: [],
        preferredIntents: [],
        ageMin: DEFAULT_MEMBER_MIN_AGE_PREFERENCE,
        ageMax: DEFAULT_MEMBER_MAX_AGE_PREFERENCE,
      },
    };

    profile.qualityScore = this.computeProfileQuality(profile);

    this.store.users.unshift(user);
    this.store.profiles.unshift(profile);

    return user;
  }

  private getUserFromToken(token: string) {
    const session = this.store.sessions.find((item) => item.token === token);

    if (!session) {
      throw new UnauthorizedException("Your session has expired.");
    }

    return this.getUserById(session.userId);
  }

  private getUserById(userId: string) {
    const user = this.store.users.find((item) => item.id === userId);

    if (!user) {
      throw new NotFoundException(`Unknown user: ${userId}`);
    }

    return user;
  }

  private getProfileRecord(userId: string) {
    const profile = this.store.profiles.find((item) => item.userId === userId);

    if (!profile) {
      throw new NotFoundException(`Unknown profile: ${userId}`);
    }

    return profile;
  }

  private getLatestVerificationCase(userId: string) {
    return (
      this.store.verificationCases
        .filter((item) => item.userId === userId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0] ?? null
    );
  }

  private getCompatibilityScore(token: string, candidateUserId: string) {
    const user = this.getUserFromToken(token);
    const profile = this.getProfileRecord(user.id);
    const candidate = this.getUserById(candidateUserId);
    const candidateProfile = this.getProfileRecord(candidateUserId);

    return this.computeCompatibilityScore(profile, candidateProfile, candidate);
  }

  private computeCompatibilityScore(
    profile: UserProfile,
    candidateProfile: UserProfile,
    candidate: AppUser,
  ) {
    let score = 62;

    if (profile.city === candidate.city) {
      score += 8;
    }

    if (profile.intent === candidateProfile.intent) {
      score += 8;
    }

    const overlappingInterests = profile.interests.filter((interest) =>
      candidateProfile.interests.includes(interest),
    ).length;
    score += overlappingInterests * 4;

    if (candidate.verificationStatus === "verified") {
      score += 5;
    }

    if (profile.preferences.preferredCities.includes(candidate.city)) {
      score += 3;
    }

    if (profile.preferences.preferredIntents.includes(candidateProfile.intent)) {
      score += 4;
    }

    return Math.min(92, Math.max(72, score));
  }

  private buildCompatibilityReasons(
    profile: UserProfile,
    candidateProfile: UserProfile,
    candidate: AppUser,
  ) {
    const reasons: string[] = [];

    if (profile.city === candidate.city) {
      reasons.push(`Both based in ${candidate.city}`);
    }

    if (profile.intent === candidateProfile.intent) {
      reasons.push("Aligned on serious intent");
    }

    const sharedInterest = profile.interests.find((interest) =>
      candidateProfile.interests.includes(interest),
    );

    if (sharedInterest) {
      reasons.push(`Shared interest in ${sharedInterest.toLowerCase()}`);
    }

    if (candidate.verificationStatus === "verified") {
      reasons.push("Verified and profile reviewed");
    }

    return reasons.slice(0, 3);
  }

  private computeProfileQuality(profile: UserProfile) {
    let score = 30;

    if (profile.bio.trim().length >= 40) {
      score += 18;
    }

    if (profile.education && !profile.education.startsWith("Select")) {
      score += 10;
    }

    if (profile.occupation && !profile.occupation.startsWith("Select")) {
      score += 10;
    }

    if (profile.city.trim().length > 1) {
      score += 10;
    }

    if (profile.interests.length >= 4) {
      score += 12;
    }

    if (profile.prompts.some((prompt) => prompt.answer.trim().length >= 20)) {
      score += 10;
    }

    return Math.min(98, score);
  }

  private getNextStep(user: AppUser) {
    if (!user.isProfileComplete) {
      return "profile";
    }

    if (user.verificationStatus === "unverified" || user.verificationStatus === "pending") {
      return "verification";
    }

    return "main";
  }

  private mapReasonToSeverity(reason: string): ReportSeverity {
    if (reason.includes("Harassment")) {
      return "Critical";
    }

    if (reason.includes("Inappropriate") || reason.includes("Fake")) {
      return "High";
    }

    if (reason.includes("serious relationship")) {
      return "Medium";
    }

    return "Low";
  }

  private percentage(part: number, total: number) {
    if (total === 0) {
      return "0.0";
    }

    return ((part / total) * 100).toFixed(1);
  }

  private formatTimeLabel(value: string) {
    const date = new Date(value);
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${minutes} ${suffix}`;
  }

  private relativeTimeLabel(value: string) {
    const diffMs = new Date(this.now()).getTime() - new Date(value).getTime();
    const diffHours = Math.max(1, Math.round(diffMs / 3_600_000));

    return `Submitted ${diffHours} hours ago`;
  }

  private buildId(prefix: string) {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
  }

  private now() {
    return new Date().toISOString();
  }

  private bumpMinutes(value: string, minutes: number) {
    const date = new Date(value);
    date.setMinutes(date.getMinutes() + minutes);
    return date.toISOString();
  }
}

