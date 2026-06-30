export type FeatureModuleDescriptor = {
  key: string;
  basePath: string;
  priority: "foundational" | "core" | "launch-critical";
  summary: string;
  plannedRoutes: string[];
  nextMilestones: string[];
};

export const FEATURE_MODULES: FeatureModuleDescriptor[] = [
  {
    key: "auth",
    basePath: "/auth",
    priority: "foundational",
    summary: "Phone and email sign-in, session verification, and account linking.",
    plannedRoutes: ["POST /supabase/exchange", "GET /session", "POST /logout"],
    nextMilestones: ["account bootstrap", "role-aware guards", "session revocation"],
  },
  {
    key: "users",
    basePath: "/users",
    priority: "foundational",
    summary: "User account status, roles, trust flags, and lifecycle transitions.",
    plannedRoutes: ["GET /me", "PATCH /me/status", "GET /:userId"],
    nextMilestones: ["status model", "admin-safe account review", "audit trail hooks"],
  },
  {
    key: "profiles",
    basePath: "/profiles",
    priority: "core",
    summary: "Profile creation, prompts, intent, interests, and completeness guidance.",
    plannedRoutes: ["GET /me", "PATCH /me", "POST /photos"],
    nextMilestones: ["profile draft flow", "media upload contracts", "completeness scoring"],
  },
  {
    key: "verification",
    basePath: "/verification",
    priority: "launch-critical",
    summary: "Identity verification submissions, review states, and trust badge visibility.",
    plannedRoutes: ["POST /cases", "GET /me", "PATCH /cases/:caseId"],
    nextMilestones: ["selfie upload intake", "review queue", "decision audit logging"],
  },
  {
    key: "matching",
    basePath: "/matching",
    priority: "core",
    summary: "Curated daily recommendations, compatibility scoring, and match actions.",
    plannedRoutes: ["GET /daily", "POST /actions", "GET /history"],
    nextMilestones: ["daily batch job", "scoring rules", "match action persistence"],
  },
  {
    key: "chat",
    basePath: "/chat",
    priority: "core",
    summary: "Conversation creation, messages, read states, and block-aware delivery rules.",
    plannedRoutes: ["GET /conversations", "POST /conversations/:id/messages", "POST /conversations/:id/read"],
    nextMilestones: ["match-gated chat unlock", "Socket.IO events", "read receipt model"],
  },
  {
    key: "reports",
    basePath: "/reports",
    priority: "launch-critical",
    summary: "Member reports, report reasons, and moderation case creation.",
    plannedRoutes: ["POST /", "GET /me", "GET /reasons"],
    nextMilestones: ["report intake DTOs", "case creation handoff", "report-from-chat support"],
  },
  {
    key: "moderation",
    basePath: "/moderation",
    priority: "launch-critical",
    summary: "Internal moderation workflows, review state changes, and escalations.",
    plannedRoutes: ["GET /cases", "PATCH /cases/:caseId", "POST /cases/:caseId/escalate"],
    nextMilestones: ["triage actions", "resolution states", "operator notes"],
  },
  {
    key: "notifications",
    basePath: "/notifications",
    priority: "core",
    summary: "Push notification orchestration and delivery logging.",
    plannedRoutes: ["POST /dispatch", "GET /logs", "POST /preferences"],
    nextMilestones: ["FCM payload service", "notification event log", "preference controls"],
  },
  {
    key: "analytics",
    basePath: "/analytics",
    priority: "foundational",
    summary: "Funnel, retention, and trust-and-safety metrics for product and ops.",
    plannedRoutes: ["GET /overview", "GET /funnel", "GET /safety"],
    nextMilestones: ["event schema", "dashboard aggregations", "ops snapshots"],
  },
  {
    key: "waitlist",
    basePath: "/waitlist",
    priority: "foundational",
    summary: "Public early-access intake, launch demand tracking, and interest snapshots.",
    plannedRoutes: ["POST /", "GET /stats"],
    nextMilestones: ["duplicate handling", "CRM handoff", "city-launch segmentation"],
  },
  {
    key: "admin",
    basePath: "/admin",
    priority: "launch-critical",
    summary: "Internal dashboard data, queues, and operator-only actions.",
    plannedRoutes: ["GET /overview", "GET /verifications", "GET /reports"],
    nextMilestones: ["role guards", "queue filters", "dashboard read models"],
  },
  {
    key: "ai",
    basePath: "/ai",
    priority: "core",
    summary: "Assistive profile help, starter prompts, and AI usage governance.",
    plannedRoutes: ["POST /profile-coach", "POST /conversation-starter", "GET /usage"],
    nextMilestones: ["provider abstraction", "prompt registry", "budget tracking"],
  },
];
