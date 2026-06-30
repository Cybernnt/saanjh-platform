import { Capacitor } from "@capacitor/core";
import type {
  BlockResponse,
  ConversationDetailResponse,
  ConversationsResponse,
  CurrentUserResponse,
  DailyMatchesResponse,
  MatchActionState,
  MemberProfileResponse,
  MyProfileResponse,
  NotificationsResponse,
  ProfileCoachResponse,
  ProfileUpdatePayload,
  ReportDecisionResponse,
  SessionSnapshot,
  UpdateProfileResponse,
  VerificationSnapshot,
} from "./types";

const WEB_API_BASE_URL = "http://127.0.0.1:4000/api/v1";
const LIVE_API_BASE_URL = "https://saanjh-member-web.netlify.app/api/v1";

function isLocalWebHostname(hostname: string) {
  return hostname === "127.0.0.1" || hostname === "localhost";
}

function resolveApiBaseUrl() {
  const webApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
  const androidApiBaseUrl = import.meta.env.VITE_ANDROID_API_BASE_URL?.trim();

  if (Capacitor.getPlatform() === "android") {
    return androidApiBaseUrl || LIVE_API_BASE_URL;
  }

  if (typeof window !== "undefined" && isLocalWebHostname(window.location.hostname)) {
    return WEB_API_BASE_URL;
  }

  if (typeof window !== "undefined" && window.location.hostname.endsWith("netlify.app")) {
    return `${window.location.origin}/api/v1`;
  }

  return webApiBaseUrl || LIVE_API_BASE_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

const SESSION_STORAGE_KEY = "saanjh.member.session";

type RequestOptions = {
  body?: unknown;
  method?: "GET" | "POST" | "PATCH";
  token?: string | null;
};

async function requestJson<T>(path: string, options: RequestOptions = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : undefined),
      ...(options.token
        ? {
            Authorization: `Bearer ${options.token}`,
          }
        : undefined),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : "SAANJH is unavailable right now.",
    );
  }

  return data as T;
}

export function getStoredSessionToken() {
  return window.localStorage.getItem(SESSION_STORAGE_KEY);
}

export function setStoredSessionToken(token: string) {
  window.localStorage.setItem(SESSION_STORAGE_KEY, token);
}

export function clearStoredSessionToken() {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

export const memberApi = {
  async exchangeSupabaseSession(accessToken: string) {
    return requestJson<SessionSnapshot>("/auth/supabase/exchange", {
      body: { accessToken },
      method: "POST",
    });
  },

  async getSession(token: string) {
    return requestJson<SessionSnapshot>("/auth/session", { token });
  },

  async logout(token: string) {
    return requestJson<{ status: "signed_out" }>("/auth/logout", {
      method: "POST",
      token,
    });
  },

  async getMe(token: string) {
    return requestJson<CurrentUserResponse>("/users/me", { token });
  },

  async getNotifications(token: string) {
    return requestJson<NotificationsResponse>("/users/me/notifications", { token });
  },

  async getMyProfile(token: string) {
    return requestJson<MyProfileResponse>("/profiles/me", { token });
  },

  async updateMyProfile(token: string, payload: ProfileUpdatePayload) {
    return requestJson<UpdateProfileResponse>("/profiles/me", {
      body: payload,
      method: "PATCH",
      token,
    });
  },

  async getMemberProfile(token: string, memberId: string) {
    return requestJson<MemberProfileResponse>(`/profiles/member/${memberId}`, { token });
  },

  async getVerification(token: string) {
    return requestJson<VerificationSnapshot>("/verification/me", { token });
  },

  async submitVerification(
    token: string,
    payload: { consentAccepted?: boolean; selfieDataUrl?: string | null },
  ) {
    return requestJson<VerificationSnapshot>("/verification/cases", {
      body: payload,
      method: "POST",
      token,
    });
  },

  async getDailyMatches(token: string) {
    return requestJson<DailyMatchesResponse>("/matching/daily", { token });
  },

  async saveMatchAction(
    token: string,
    payload: { action: MatchActionState; recommendationId: string },
  ) {
    return requestJson<{
      action: MatchActionState;
      conversationId: string | null;
      recommendation: DailyMatchesResponse["spotlight"];
    }>("/matching/actions", {
      body: payload,
      method: "POST",
      token,
    });
  },

  async getConversations(token: string) {
    return requestJson<ConversationsResponse>("/chat/conversations", { token });
  },

  async getConversation(token: string, conversationId: string) {
    return requestJson<ConversationDetailResponse>(
      `/chat/conversations/${conversationId}`,
      { token },
    );
  },

  async sendMessage(token: string, conversationId: string, body: string) {
    return requestJson<ConversationDetailResponse>(
      `/chat/conversations/${conversationId}/messages`,
      {
        body: { body },
        method: "POST",
        token,
      },
    );
  },

  async createReport(
    token: string,
    payload: {
      blockAfterReport?: boolean;
      conversationId?: string | null;
      detail?: string;
      reason: string;
      reportedUserId: string;
    },
  ) {
    return requestJson<ReportDecisionResponse>("/reports", {
      body: payload,
      method: "POST",
      token,
    });
  },

  async blockMember(token: string, memberId: string) {
    return requestJson<BlockResponse>("/reports/block", {
      body: { memberId },
      method: "POST",
      token,
    });
  },

  async profileCoach(
    token: string,
    payload: {
      bio: string;
      city?: string;
      fullName?: string;
      interests: string[];
      intent?: string;
      occupation?: string;
      promptAnswer?: string;
    },
  ) {
    return requestJson<ProfileCoachResponse>("/ai/profile-coach", {
      body: payload,
      method: "POST",
      token,
    });
  },
};
