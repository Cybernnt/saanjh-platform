import { startTransition, useDeferredValue, useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BellRing,
  CalendarDays,
  CheckCheck,
  Clock3,
  Eye,
  Flag,
  LayoutDashboard,
  LineChart,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Users,
} from "lucide-react";
import "./App.css";

type ViewKey = "overview" | "members" | "verifications" | "reports";

type NavigationItem = {
  id:
    | ViewKey
    | "members"
    | "chats"
    | "moderation"
    | "analytics"
    | "alerts"
    | "settings";
  label: string;
  icon: LucideIcon;
  enabled: boolean;
};

type Metric = {
  label: string;
  value: string;
  delta: string;
  tone: "success" | "warning" | "danger";
};

type Trend = {
  label: string;
  value: string;
  color: string;
  points: number[];
};

type SystemHealthRow = {
  service: string;
  status: string;
  tone: string;
};

type AlertRow = {
  tone: "High" | "Medium" | "Info";
  title: string;
  meta: string;
};

type MemberRow = {
  age: number;
  city: string;
  fullName: string;
  id: string;
  intent: string;
  occupation: string;
  profileComplete: boolean;
  qualityScore: number;
  status: "active" | "blocked";
  verificationStatus: "unverified" | "pending" | "verified" | "rejected";
  visualKey: string;
};

type VerificationCase = {
  age: number;
  city: string;
  memberId: string;
  name: string;
  reviewNote?: string | null;
  submittedAt: string;
  state: "Submitted" | "Under review" | "Review later" | "Approved" | "Rejected";
  verificationCaseId: string;
  visualKey: string;
};

type VerificationTab = {
  label: string;
  count: number;
  active: boolean;
};

type ReportRow = {
  age: number;
  assignee: string;
  city: string;
  id: string;
  name: string;
  reason: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In review" | "Resolved";
};

type OverviewResponse = {
  timeframeLabel: string;
  header: {
    queueStatus: string;
    alertSummary: string;
  };
  metrics: Metric[];
  trends: Trend[];
  systemHealth: SystemHealthRow[];
  alerts: AlertRow[];
  lastUpdatedAt: string;
};

type VerificationsResponse = {
  tabs: VerificationTab[];
  cases: VerificationCase[];
  lastUpdatedAt: string;
};

type MembersResponse = {
  items: MemberRow[];
  lastUpdatedAt: string;
};

type ReportsResponse = {
  rows: ReportRow[];
  guidance: {
    title: string;
    copy: string;
    ctaLabel: string;
  };
  lastUpdatedAt: string;
};

type DashboardData = {
  members: MembersResponse;
  overview: OverviewResponse;
  verifications: VerificationsResponse;
  reports: ReportsResponse;
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:4000/api/v1";

const navigation: NavigationItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, enabled: true },
  { id: "members", label: "Members", icon: Users, enabled: true },
  { id: "verifications", label: "Verifications", icon: BadgeCheck, enabled: true },
  { id: "reports", label: "Reports", icon: Flag, enabled: true },
  { id: "chats", label: "Chats", icon: MessageSquare, enabled: false },
  { id: "moderation", label: "Moderation", icon: ShieldAlert, enabled: false },
  { id: "analytics", label: "Analytics", icon: LineChart, enabled: false },
  { id: "alerts", label: "Alerts", icon: BellRing, enabled: false },
  { id: "settings", label: "Settings", icon: Settings, enabled: false },
];

async function requestJson<T extends Record<string, unknown>>(
  path: string,
  options: {
    body?: Record<string, string>;
    method?: "GET" | "PATCH";
    signal?: AbortSignal;
  } = {},
) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });
  const data = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : "The dashboard API is unavailable right now.",
    );
  }

  return data as T;
}

function BrandMark() {
  return (
    <svg aria-hidden="true" className="brand-mark" viewBox="0 0 64 64" fill="none">
      <path
        d="M32 8c4.4 8.8 4.4 15.2 0 24-4.4-8.8-4.4-15.2 0-24Z"
        fill="currentColor"
      />
      <path
        d="M32 56c-4.4-8.8-4.4-15.2 0-24 4.4 8.8 4.4 15.2 0 24Z"
        fill="currentColor"
      />
      <path
        d="M8 32c8.8-4.4 15.2-4.4 24 0-8.8 4.4-15.2 4.4-24 0Z"
        fill="currentColor"
      />
      <path
        d="M56 32c-8.8 4.4-15.2 4.4-24 0 8.8-4.4 15.2-4.4 24 0Z"
        fill="currentColor"
      />
      <path
        d="M17 17c8.1.9 13.1 3.7 18 10-8.1-.9-13.1-3.7-18-10Z"
        fill="currentColor"
      />
      <path
        d="M47 47c-8.1-.9-13.1-3.7-18-10 8.1.9 13.1 3.7 18 10Z"
        fill="currentColor"
      />
      <path
        d="M47 17c-.9 8.1-3.7 13.1-10 18 .9-8.1 3.7-13.1 10-18Z"
        fill="currentColor"
      />
      <path
        d="M17 47c.9-8.1 3.7-13.1 10-18-.9 8.1-3.7 13.1-10 18Z"
        fill="currentColor"
      />
      <circle cx="32" cy="32" r="4.5" fill="currentColor" />
    </svg>
  );
}

function Sparkline({ trend }: { trend: Trend }) {
  const width = 132;
  const height = 48;
  const maxPoint = Math.max(...trend.points);
  const minPoint = Math.min(...trend.points);
  const range = Math.max(maxPoint - minPoint, 1);

  const path = trend.points
    .map((point, index) => {
      const x = (index / (trend.points.length - 1)) * width;
      const y = height - ((point - minPoint) / range) * (height - 6) - 3;

      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="sparkline" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={trend.color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return <span className="avatar">{initials}</span>;
}

function TonePill({
  children,
  tone,
}: {
  children: string;
  tone:
    | "success"
    | "warning"
    | "danger"
    | "neutral"
    | "high"
    | "critical"
    | "medium"
    | "low"
    | "open"
    | "review";
}) {
  return <span className={`tone-pill tone-${tone}`}>{children}</span>;
}

function ArtifactCard({
  title,
  meta,
  variant,
}: {
  title: string;
  meta: string;
  variant: "portrait" | "document" | "signal";
}) {
  return (
    <div className={`artifact-card artifact-${variant}`}>
      <div className="artifact-visual" />
      <div className="artifact-copy">
        <h4>{title}</h4>
        <p>{meta}</p>
      </div>
    </div>
  );
}

function StatusView({
  title,
  message,
  tone,
  onRetry,
}: {
  title: string;
  message: string;
  tone: "loading" | "error";
  onRetry?: () => void;
}) {
  return (
    <section className="content-stack">
      <div className={`section-card status-card ${tone === "error" ? "status-error" : ""}`}>
        <div className="status-copy">
          <div className="status-icon">
            {tone === "error" ? (
              <TriangleAlert size={22} strokeWidth={1.9} />
            ) : (
              <Clock3 size={22} strokeWidth={1.9} />
            )}
          </div>
          <div>
            <h2>{title}</h2>
            <p>{message}</p>
          </div>
        </div>
        {onRetry ? (
          <button type="button" className="ghost-button" onClick={onRetry}>
            Try again
          </button>
        ) : null}
      </div>
    </section>
  );
}

function OverviewView({ data }: { data: OverviewResponse }) {
  return (
    <section className="content-stack">
      <div className="section-card">
        <div className="section-head">
          <div>
            <h2>Platform overview</h2>
            <p>Key metrics and system health at a glance.</p>
          </div>
          <button type="button" className="chip-button">
            <CalendarDays size={16} strokeWidth={1.9} />
            {data.timeframeLabel}
          </button>
        </div>

        <div className="metrics-grid">
          {data.metrics.map((metric) => (
            <article key={metric.label} className="metric-card">
              <p>{metric.label}</p>
              <h3>{metric.value}</h3>
              <span className={`metric-delta metric-${metric.tone}`}>{metric.delta}</span>
            </article>
          ))}
        </div>

        <div className="overview-grid">
          <div className="subsection">
            <div className="subsection-title">Trends (last 7 days)</div>
            <div className="trend-grid">
              {data.trends.map((trend) => (
                <article key={trend.label} className="trend-card">
                  <div className="trend-header">
                    <div>
                      <p>{trend.label}</p>
                      <h4>{trend.value}</h4>
                    </div>
                  </div>
                  <Sparkline trend={trend} />
                </article>
              ))}
            </div>
          </div>

          <div className="overview-side">
            <div className="subsection">
              <div className="subsection-title">System health</div>
              <div className="health-list">
                {data.systemHealth.map((item) => (
                  <div key={item.service} className="health-row">
                    <span>{item.service}</span>
                    <div className="health-meta">
                      <span>{item.status}</span>
                      <TonePill tone="success">{item.tone}</TonePill>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="subsection">
              <div className="subsection-title">Recent alerts</div>
              <div className="alert-list">
                {data.alerts.map((alert) => (
                  <article key={alert.title} className="alert-row">
                    <div>
                      <div className="alert-title">
                        <span className={`alert-dot alert-${alert.tone.toLowerCase()}`} />
                        {alert.title}
                      </div>
                      <p>{alert.meta}</p>
                    </div>
                    <button type="button" className="ghost-button">
                      View
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MembersView({ data }: { data: MembersResponse }) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const filteredMembers = data.items.filter((member) => {
    const query = deferredSearchValue.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      member.fullName.toLowerCase().includes(query) ||
      member.city.toLowerCase().includes(query) ||
      member.occupation.toLowerCase().includes(query) ||
      member.intent.toLowerCase().includes(query)
    );
  });

  return (
    <section className="content-stack">
      <div className="section-card">
        <div className="section-head">
          <div>
            <h2>Live member directory</h2>
            <p>Track member health, intent, and verification readiness in one place.</p>
          </div>
          <div className="toolbar">
            <label className="search-field">
              <Search size={16} strokeWidth={1.9} />
              <input
                type="search"
                placeholder="Search by name, city, or intent"
                aria-label="Search members"
                value={searchValue}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                }}
              />
            </label>
            <button type="button" className="chip-button">
              {filteredMembers.length} members
            </button>
          </div>
        </div>

        <div className="members-grid">
          {filteredMembers.map((member) => (
            <article key={member.id} className="member-card">
              <div className="member-card-head">
                <div className="member-meta">
                  <Avatar name={member.fullName} />
                  <div>
                    <h3>{member.fullName}</h3>
                    <p>
                      {member.age} - {member.city}
                    </p>
                    <span>{member.occupation}</span>
                  </div>
                </div>
                <TonePill tone={member.status === "blocked" ? "danger" : "success"}>
                  {member.status}
                </TonePill>
              </div>

              <div className="member-tag-row">
                <TonePill
                  tone={
                    member.verificationStatus === "verified"
                      ? "success"
                      : member.verificationStatus === "pending"
                        ? "warning"
                        : member.verificationStatus === "rejected"
                          ? "danger"
                          : "neutral"
                  }
                >
                  {member.verificationStatus}
                </TonePill>
                <TonePill tone={member.profileComplete ? "success" : "review"}>
                  {member.profileComplete ? "Profile complete" : "Needs profile work"}
                </TonePill>
              </div>

              <div className="member-stats">
                <div>
                  <p>Intent</p>
                  <strong>{member.intent}</strong>
                </div>
                <div>
                  <p>Profile quality</p>
                  <strong>{member.qualityScore}%</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function VerificationsView({
  activeCaseId,
  data,
  onDecision,
}: {
  activeCaseId: string | null;
  data: VerificationsResponse;
  onDecision: (
    verificationCaseId: string,
    decision: "Approved" | "Rejected" | "Review later" | "Under review",
  ) => Promise<void>;
}) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const filteredCases = data.cases.filter((item) => {
    const query = deferredSearchValue.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      item.name.toLowerCase().includes(query) ||
      item.memberId.toLowerCase().includes(query) ||
      item.city.toLowerCase().includes(query)
    );
  });

  return (
    <section className="content-stack">
      <div className="section-card">
        <div className="section-head">
          <div>
            <h2>Verification review</h2>
            <p>Review selfie verification submissions without needing engineering support.</p>
          </div>
          <div className="toolbar">
            <label className="search-field">
              <Search size={16} strokeWidth={1.9} />
              <input
                type="search"
                placeholder="Search by name or ID"
                aria-label="Search verification submissions"
                value={searchValue}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                }}
              />
            </label>
            <button type="button" className="chip-button">
              Queue live
            </button>
          </div>
        </div>

        <div className="tab-row">
          {data.tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              className={`tab-pill ${tab.active ? "tab-pill-active" : ""}`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="verification-list">
          {filteredCases.map((item) => (
            <article key={item.verificationCaseId} className="verification-card">
              <div className="verification-head">
                <div className="member-meta">
                  <Avatar name={item.name} />
                  <div>
                    <h3>{item.name}</h3>
                    <p>
                      {item.age} - {item.city}
                    </p>
                    <span>Member ID: {item.memberId}</span>
                  </div>
                </div>
                <TonePill
                  tone={
                    item.state === "Submitted"
                      ? "warning"
                      : item.state === "Under review"
                        ? "review"
                        : "neutral"
                  }
                >
                  {item.state}
                </TonePill>
              </div>

              <div className="artifact-grid">
                <ArtifactCard
                  title="Selfie submitted"
                  meta={item.submittedAt}
                  variant="portrait"
                />
                <ArtifactCard
                  title="Document attached"
                  meta={item.reviewNote ?? "Data check complete"}
                  variant="document"
                />
                <ArtifactCard
                  title="Trust signal"
                  meta={item.reviewNote ? "Needs reviewer note" : "Liveness passed"}
                  variant="signal"
                />
              </div>

              <div className="verification-actions">
                <button
                  type="button"
                  className="ghost-button"
                  disabled={activeCaseId === item.verificationCaseId}
                  onClick={() => {
                    void onDecision(item.verificationCaseId, "Review later");
                  }}
                >
                  Review later
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  disabled={activeCaseId === item.verificationCaseId}
                  onClick={() => {
                    void onDecision(item.verificationCaseId, "Under review");
                  }}
                >
                  Start review
                </button>
                <button
                  type="button"
                  className="danger-button"
                  disabled={activeCaseId === item.verificationCaseId}
                  onClick={() => {
                    void onDecision(item.verificationCaseId, "Rejected");
                  }}
                >
                  {activeCaseId === item.verificationCaseId ? "Saving..." : "Reject"}
                </button>
                <button
                  type="button"
                  className="success-button"
                  disabled={activeCaseId === item.verificationCaseId}
                  onClick={() => {
                    void onDecision(item.verificationCaseId, "Approved");
                  }}
                >
                  <CheckCheck size={16} strokeWidth={2} />
                  {activeCaseId === item.verificationCaseId ? "Saving..." : "Approve"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReportsView({
  activeReportId,
  data,
  onUpdate,
}: {
  activeReportId: string | null;
  data: ReportsResponse;
  onUpdate: (reportId: string, status: "Open" | "In review" | "Resolved") => Promise<void>;
}) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const filteredRows = data.rows.filter((row) => {
    const query = deferredSearchValue.trim().toLowerCase();

    if (!query) {
      return true;
    }

    return (
      row.name.toLowerCase().includes(query) ||
      row.reason.toLowerCase().includes(query) ||
      row.assignee.toLowerCase().includes(query)
    );
  });

  return (
    <section className="content-stack">
      <div className="section-card">
        <div className="section-head">
          <div>
            <h2>Reports and moderation</h2>
            <p>Review and take action on reported content and member issues.</p>
          </div>
          <div className="toolbar">
            <label className="search-field">
              <Search size={16} strokeWidth={1.9} />
              <input
                type="search"
                placeholder="Search by name, reason, or assignee"
                aria-label="Search reports"
                value={searchValue}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                }}
              />
            </label>
            <button type="button" className="chip-button">
              {filteredRows.length} active rows
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <div className="table-head report-row">
            <span>Reported member</span>
            <span>Reason</span>
            <span>Severity</span>
            <span>Status</span>
            <span>Assigned to</span>
            <span />
          </div>
          {filteredRows.map((row) => (
            <div key={row.id} className="report-row">
              <div className="report-member">
                <Avatar name={row.name} />
                <div>
                  <strong>{row.name}</strong>
                  <p>
                    {row.age} - {row.city}
                  </p>
                </div>
              </div>
              <span className="report-reason">{row.reason}</span>
              <TonePill
                tone={
                  row.severity === "Critical"
                    ? "critical"
                    : row.severity === "High"
                      ? "high"
                      : row.severity === "Medium"
                        ? "medium"
                        : "low"
                }
              >
                {row.severity}
              </TonePill>
              <TonePill
                tone={
                  row.status === "In review"
                    ? "review"
                    : row.status === "Resolved"
                      ? "success"
                      : "open"
                }
              >
                {row.status}
              </TonePill>
              <span>{row.assignee}</span>
              <div className="report-actions">
                <button
                  type="button"
                  className="icon-button"
                  disabled={activeReportId === row.id}
                  aria-label={`Update report ${row.id}`}
                  onClick={() => {
                    const nextStatus =
                      row.status === "Open"
                        ? "In review"
                        : row.status === "In review"
                          ? "Resolved"
                          : "Open";
                    void onUpdate(row.id, nextStatus);
                  }}
                >
                  <MoreHorizontal size={16} strokeWidth={1.9} />
                </button>
                <button
                  type="button"
                  className="ghost-button compact-button"
                  disabled={activeReportId === row.id}
                  onClick={() => {
                    const nextStatus =
                      row.status === "Open"
                        ? "In review"
                        : row.status === "In review"
                          ? "Resolved"
                          : "Open";
                    void onUpdate(row.id, nextStatus);
                  }}
                >
                  {row.status === "Open"
                    ? "Mark in review"
                    : row.status === "In review"
                      ? "Resolve"
                      : "Reopen"}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="guidance-card">
          <div className="guidance-copy">
            <ShieldCheck size={20} strokeWidth={1.8} />
            <div>
              <h3>{data.guidance.title}</h3>
              <p>{data.guidance.copy}</p>
            </div>
          </div>
          <button type="button" className="ghost-button">
            <Eye size={16} strokeWidth={1.9} />
            {data.guidance.ctaLabel}
          </button>
        </div>
      </div>
    </section>
  );
}

async function fetchDashboardBundle(signal?: AbortSignal) {
  const [overview, members, verifications, reports] = await Promise.all([
    requestJson<OverviewResponse>("/admin/overview", { signal }),
    requestJson<MembersResponse>("/admin/users", { signal }),
    requestJson<VerificationsResponse>("/admin/verifications", { signal }),
    requestJson<ReportsResponse>("/admin/reports", { signal }),
  ]);

  return {
    members,
    overview,
    reports,
    verifications,
  };
}

function App() {
  const [activeView, setActiveView] = useState<ViewKey>("overview");
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [activeVerificationId, setActiveVerificationId] = useState<string | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoadState("loading");
      setErrorMessage("");

      try {
        const nextDashboard = await fetchDashboardBundle(controller.signal);
        setDashboardData(nextDashboard);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setLoadState("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "We could not load the latest dashboard data.",
        );
      }
    }

    void loadDashboard();

    return () => {
      controller.abort();
    };
  }, [reloadKey]);

  const queueStatus =
    dashboardData?.overview.header.queueStatus ??
    (loadState === "loading" ? "Loading latest queue data..." : "Queue data unavailable");
  const alertSummary =
    dashboardData?.overview.header.alertSummary ??
    (loadState === "loading" ? "Checking active alerts..." : "Alert status unavailable");

  function handleRetry() {
    startTransition(() => {
      setReloadKey((current) => current + 1);
    });
  }

  async function handleVerificationDecision(
    verificationCaseId: string,
    decision: "Approved" | "Rejected" | "Review later" | "Under review",
  ) {
    setActiveVerificationId(verificationCaseId);

    try {
      await requestJson<VerificationsResponse>(`/admin/verifications/${verificationCaseId}`, {
        body: {
          decision,
          reviewerName: "Meera Nair",
        },
        method: "PATCH",
      });
      const nextDashboard = await fetchDashboardBundle();
      setDashboardData(nextDashboard);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not update that verification case.",
      );
    } finally {
      setActiveVerificationId(null);
    }
  }

  async function handleReportUpdate(
    reportId: string,
    status: "Open" | "In review" | "Resolved",
  ) {
    setActiveReportId(reportId);

    try {
      await requestJson<ReportsResponse>(`/admin/reports/${reportId}`, {
        body: {
          assignee: "Meera Nair",
          note: status,
          status,
        },
        method: "PATCH",
      });
      const nextDashboard = await fetchDashboardBundle();
      setDashboardData(nextDashboard);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "We could not update that report.",
      );
    } finally {
      setActiveReportId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <a href="/" className="brand-link">
              <BrandMark />
              <span>SAANJH</span>
            </a>
            <p>Trust, safety, and community care.</p>
          </div>

          <nav className="sidebar-nav" aria-label="Admin navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeView;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? "nav-item-active" : ""}`}
                  onClick={() => {
                    if (item.enabled) {
                      startTransition(() => {
                        setActiveView(item.id as ViewKey);
                      });
                    }
                  }}
                  aria-disabled={!item.enabled}
                >
                  <span className="nav-item-main">
                    <Icon size={16} strokeWidth={1.9} />
                    {item.label}
                  </span>
                  {!item.enabled && <span className="nav-soon">Soon</span>}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-profile">
            <Avatar name="Meera Nair" />
            <div>
              <strong>Meera Nair</strong>
              <p>Admin</p>
            </div>
          </div>
        </aside>

        <main className="admin-main" aria-busy={loadState === "loading"}>
          <header className="page-header">
            <div>
              <div className="page-kicker">SAANJH Admin Dashboard</div>
              <h1>Meaningful operations for a trust-first product.</h1>
            </div>
            <div className="header-meta">
              <div className="meta-card">
                <Clock3 size={18} strokeWidth={1.9} />
                <span>{queueStatus}</span>
              </div>
              <div className="meta-card">
                <TriangleAlert size={18} strokeWidth={1.9} />
                <span>{alertSummary}</span>
              </div>
            </div>
          </header>

          {loadState === "loading" ? (
            <StatusView
              title="Loading operations snapshot"
              message="Pulling the latest overview, verification queue, and moderation reports from the API."
              tone="loading"
            />
          ) : null}

          {loadState === "error" ? (
            <StatusView
              title="Dashboard data is unavailable"
              message={errorMessage}
              tone="error"
              onRetry={handleRetry}
            />
          ) : null}

          {loadState === "ready" && dashboardData ? (
            <>
              {activeView === "overview" ? (
                <OverviewView data={dashboardData.overview} />
              ) : null}
              {activeView === "members" ? (
                <MembersView data={dashboardData.members} />
              ) : null}
              {activeView === "verifications" ? (
                <VerificationsView
                  activeCaseId={activeVerificationId}
                  data={dashboardData.verifications}
                  onDecision={handleVerificationDecision}
                />
              ) : null}
              {activeView === "reports" ? (
                <ReportsView
                  activeReportId={activeReportId}
                  data={dashboardData.reports}
                  onUpdate={handleReportUpdate}
                />
              ) : null}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default App;
