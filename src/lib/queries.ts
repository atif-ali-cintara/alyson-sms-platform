import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { Recommendation } from "./types";

export const queryKeys = {
  overview: ["overview"] as const,
  campaigns: (filters?: { status?: string; vertical?: string }) => ["campaigns", filters] as const,
  campaign: (id: string) => ["campaign", id] as const,
  phoneNumbers: ["phoneNumbers"] as const,
  platforms: ["platforms"] as const,
  creatives: ["creatives"] as const,
  recommendations: ["recommendations"] as const,
  compliance: (campaignId?: string) => ["compliance", campaignId] as const,
  reports: ["reports"] as const,
  settings: ["settings"] as const,
  notifications: ["notifications"] as const,
  reportingSummary: (from?: string, to?: string) => ["reportingSummary", from, to] as const,
};

export function useNotifications() {
  return useQuery({ queryKey: queryKeys.notifications, queryFn: api.notifications });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.markNotificationRead(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}

export function useOverview(range?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: [...queryKeys.overview, range?.from, range?.to],
    queryFn: () => api.overview(range),
  });
}

export function useClients() {
  return useQuery({ queryKey: ["clients"], queryFn: api.clients });
}

export function useCampaigns(filters?: { status?: string; vertical?: string }) {
  return useQuery({ queryKey: queryKeys.campaigns(filters), queryFn: () => api.campaigns(filters) });
}

export function useCampaign(id: string) {
  return useQuery({ queryKey: queryKeys.campaign(id), queryFn: () => api.campaign(id), enabled: !!id });
}

export function usePhoneNumbers() {
  return useQuery({ queryKey: queryKeys.phoneNumbers, queryFn: api.phoneNumbers });
}

export function usePlatforms() {
  return useQuery({ queryKey: queryKeys.platforms, queryFn: api.platforms });
}

export function useCreatives() {
  return useQuery({ queryKey: queryKeys.creatives, queryFn: api.creatives });
}

export function useRecommendations() {
  return useQuery({ queryKey: queryKeys.recommendations, queryFn: api.recommendations });
}

export function useCompliance(campaignId = "c_1") {
  return useQuery({ queryKey: queryKeys.compliance(campaignId), queryFn: () => api.compliance(campaignId) });
}

export function useReports() {
  return useQuery({ queryKey: queryKeys.reports, queryFn: api.reports });
}

export function useReportingSummary(range?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: queryKeys.reportingSummary(range?.from, range?.to),
    queryFn: () => api.reportingSummary(range),
  });
}

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: api.settings });
}

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["overview"] });
    void qc.invalidateQueries({ queryKey: ["campaigns"] });
    void qc.invalidateQueries({ queryKey: ["campaign"] });
    void qc.invalidateQueries({ queryKey: ["phoneNumbers"] });
    void qc.invalidateQueries({ queryKey: ["platforms"] });
    void qc.invalidateQueries({ queryKey: ["creatives"] });
    void qc.invalidateQueries({ queryKey: ["recommendations"] });
    void qc.invalidateQueries({ queryKey: ["compliance"] });
    void qc.invalidateQueries({ queryKey: ["reports"] });
  };
}

export function useUpdateRecommendation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Recommendation["status"] }) =>
      api.updateRecommendation(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.recommendations });
      void qc.invalidateQueries({ queryKey: queryKeys.overview });
      void qc.invalidateQueries({ queryKey: queryKeys.campaigns() });
    },
  });
}
