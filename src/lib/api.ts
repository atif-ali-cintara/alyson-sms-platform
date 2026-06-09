import type { Campaign, Creative, OverviewData, PhoneNumber, Platform, Recommendation } from "./types";
import type { AppUser, UserRole } from "./user-types";
import type { AppNotification, NotificationsResponse } from "./notification-types";
import { getStoredUserId } from "./user-session";

const API = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": String(getStoredUserId()),
      ...init?.headers,
    },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? `Request failed: ${res.status}`);
  }
  if (res.headers.get("content-type")?.includes("text/")) {
    return res.text() as Promise<T>;
  }
  return res.json() as Promise<T>;
}

export type CreateCampaignInput = {
  campaignName: string;
  clientId: number;
  vertical: string;
  platformId: number;
  phoneNumberId: number;
  creativeId: number;
  audience?: string;
  landingPage?: string;
};

export const api = {
  health: () => request<{ ok: boolean; backend: string }>("/health"),
  overview: (params?: { from?: string; to?: string }) => {
    const q = new URLSearchParams();
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const qs = q.toString();
    return request<OverviewData>(`/overview${qs ? `?${qs}` : ""}`);
  },
  clients: () => request<{ id: number; name: string; vertical: string; accountStatus: string }[]>("/clients"),
  campaigns: (params?: { status?: string; vertical?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.vertical) q.set("vertical", params.vertical);
    const qs = q.toString();
    return request<Campaign[]>(`/campaigns${qs ? `?${qs}` : ""}`);
  },
  campaign: (id: string) => request<Campaign>(`/campaigns/${id}`),
  createCampaign: (body: CreateCampaignInput) =>
    request<Campaign>("/campaigns", { method: "POST", body: JSON.stringify(body) }),
  deleteCampaign: (id: string) => request<{ ok: boolean }>(`/campaigns/${id}`, { method: "DELETE" }),
  pauseCampaign: (id: string) => request<Campaign>(`/campaigns/${id}/pause`, { method: "POST" }),
  rotateNumber: (id: string) =>
    request<{ ok: boolean; campaign: Campaign }>(`/campaigns/${id}/rotate-number`, { method: "POST" }),
  testCreative: (id: string, creativeId?: number) =>
    request<{ ok: boolean; message: string }>(`/campaigns/${id}/test-creative`, {
      method: "POST",
      body: JSON.stringify({ creativeId }),
    }),
  phoneNumbers: () => request<PhoneNumber[]>("/phone-numbers"),
  addPhoneNumber: (body: { number?: string; type?: string }) =>
    request<PhoneNumber[]>("/phone-numbers", { method: "POST", body: JSON.stringify(body) }),
  platforms: () => request<Platform[]>("/platforms"),
  platformOverride: (id: string, reason: string) =>
    request<{ ok: boolean }>(`/platforms/${id}/override`, { method: "POST", body: JSON.stringify({ reason }) }),
  usePlatform: (id: string) => request<{ ok: boolean }>(`/platforms/${id}/use-for-campaign`, { method: "POST" }),
  creatives: () => request<Creative[]>("/creatives"),
  createCreative: (body: { copy?: string; theme?: string }) =>
    request<Creative>("/creatives", { method: "POST", body: JSON.stringify(body) }),
  updateCreative: (id: string, body: { copy?: string; suggestion?: string }) =>
    request<Creative>(`/creatives/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  abTestCreative: (id: string) =>
    request<{ ok: boolean; message: string }>(`/creatives/${id}/ab-test`, { method: "POST" }),
  recommendations: () => request<Recommendation[]>("/recommendations"),
  updateRecommendation: (id: string, status: Recommendation["status"]) =>
    request<Recommendation>(`/recommendations/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  approveBulkRecommendations: (risk = "low") =>
    request<Recommendation[]>(`/recommendations/approve-bulk?risk=${risk}`, { method: "POST" }),
  compliance: (campaignId?: string) =>
    request<{
      criteria: { label: string; score: number; status: string; source: string }[];
      riskBreakdown: { label: string; value: string; tone: string }[];
      requiredFixes: string[];
      canSend: "Yes" | "No" | "Needs Review";
      campaignId: string;
    }>(`/compliance${campaignId ? `?campaignId=${campaignId}` : ""}`),
  runComplianceCheck: (campaignId?: string) =>
    request<Awaited<ReturnType<typeof api.compliance>>>("/compliance/checks", {
      method: "POST",
      body: JSON.stringify({ campaignId }),
    }),
  approveSend: (campaignId?: string, overrideReason?: string) =>
    request<Awaited<ReturnType<typeof api.compliance>>>("/compliance/approve-send", {
      method: "POST",
      body: JSON.stringify({ campaignId, overrideReason }),
    }),
  copilotChat: (message: string) =>
    request<{ role: string; text: string; metrics?: { label: string; value: string; tone?: string }[] }>(
      "/copilot/chat",
      { method: "POST", body: JSON.stringify({ message }) },
    ),
  reports: () =>
    request<{ id: number; title: string; description: string; type: string; generatedAt: string }[]>("/reports"),
  reportingSummary: (params?: { from?: string; to?: string }) => {
    const q = new URLSearchParams();
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const qs = q.toString();
    return request<import("./report-types").ReportingSummary>(`/reports/summary${qs ? `?${qs}` : ""}`);
  },
  createCustomReport: (config: import("./report-types").CustomReportConfig) =>
    request<{ id: number; title: string; description: string }>("/reports/custom", {
      method: "POST",
      body: JSON.stringify(config),
    }),
  downloadReport: (id: number, format: "csv" | "json" | "pdf") =>
    request<string>(`/reports/${id}/download?format=${format}`),
  settings: () => request<Record<string, string>>("/settings"),
  updateSettings: (body: Record<string, string>) =>
    request<Record<string, string>>("/settings", { method: "PUT", body: JSON.stringify(body) }),
  search: (q: string) =>
    request<{ campaigns: Campaign[]; phoneNumbers: PhoneNumber[]; creatives: Creative[] }>(
      `/search?q=${encodeURIComponent(q)}`,
    ),
  notifications: () => request<NotificationsResponse>("/notifications"),
  markNotificationRead: (id: number) =>
    request<AppNotification>(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () =>
    request<{ ok: boolean; count: number }>("/notifications/read-all", { method: "POST" }),
  currentUser: () =>
    request<{ user: AppUser; privileges: string[] }>("/users/me"),
  updateCurrentUser: (body: Partial<{
    name: string;
    email: string;
    title: string;
    department: string;
    timezone: string;
    notifyEmail: boolean;
    notifyInApp: boolean;
  }>) =>
    request<{ user: AppUser; privileges: string[] }>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  listUsers: () =>
    request<(AppUser & { privileges: string[] })[]>("/users"),
  updateUser: (id: number, body: Partial<{ name: string; email: string; role: UserRole; title: string; department: string }>) =>
    request<{ user: AppUser; privileges: string[] }>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  exportOverview: (params?: { format?: "csv" | "json" | "pdf"; from?: string; to?: string }) => {
    const q = new URLSearchParams();
    if (params?.format) q.set("format", params.format);
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const qs = q.toString();
    return request<string>(`/export/overview${qs ? `?${qs}` : ""}`);
  },
};
