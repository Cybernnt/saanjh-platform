import type { PlatformStore } from "./platform.types";

export function createSeedStore(): PlatformStore {
  return {
    users: [
      {
        id: "admin_meera",
        role: "admin",
        authProvider: "local",
        externalAuthId: null,
        fullName: "Meera Nair",
        age: 34,
        city: "Bengaluru",
        state: "Karnataka",
        email: "meera@saanjh.app",
        phoneNumber: "+91 9000000100",
        occupation: "Community Lead",
        education: "MBA",
        verificationStatus: "verified",
        status: "active",
        isProfileComplete: true,
        visualKey: "meera",
        createdAt: "2026-06-20T09:00:00.000Z",
        lastActiveAt: "2026-06-29T09:00:00.000Z",
        blockedUserIds: [],
      },
    ],
    profiles: [],
    verificationCases: [],
    recommendations: [],
    conversations: [],
    messages: [],
    reports: [],
    notifications: [],
    sessions: [],
    aiUsageLogs: [],
    adminAuditLogs: [],
  };
}
