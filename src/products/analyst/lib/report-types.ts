export type CustomReportConfig = {
  title: string;
  description?: string;
  dateFrom: string;
  dateTo: string;
  format: "csv" | "json" | "pdf";
  metrics: string[];
  groupBy: "campaign" | "client" | "vertical" | "platform";
  sections: {
    kpiSummary: boolean;
    campaigns: boolean;
    phoneNumbers: boolean;
    platforms: boolean;
    creatives: boolean;
  };
  filters: {
    vertical?: string;
    status?: string;
    clientId?: number;
    account?: string;
    platform?: string;
  };
};

export type ReportingSummary = {
  source: string;
  dateRange: { from: string; to: string; dropCount: number };
  activeRange: { from?: string; to?: string };
  kpis: {
    messagesSent: number;
    delivered: number;
    revenue: number;
    spend: number;
    netProfit: number;
    clientLeads: number;
    deliveryRate: number;
    ctr: number;
    stopRate: number;
    roas: number;
    dropCount: number;
  };
  trend: { date: string; profit: number; revenue: number; sends: number; leads: number }[];
  platforms: string[];
  accounts: string[];
  topAccounts: { account: string; revenue: number; spend: number; profit: number; leads: number }[];
  recentDrops: {
    dropId: string;
    date: string;
    platform: string;
    account: string;
    audience: string;
    sends: number;
    revenue: number;
    leads: number;
  }[];
};

export const REPORT_METRICS = [
  { id: "messagesSent", label: "Messages sent" },
  { id: "delivered", label: "Delivered" },
  { id: "deliveryRate", label: "Delivery rate" },
  { id: "ctr", label: "CTR" },
  { id: "conversionRate", label: "Conversion rate" },
  { id: "stopRate", label: "STOP rate" },
  { id: "netProfit", label: "Net profit" },
  { id: "revenue", label: "Revenue" },
  { id: "spend", label: "Spend" },
  { id: "clientLeads", label: "Client leads" },
  { id: "performanceScore", label: "Performance score" },
  { id: "complianceScore", label: "Compliance score" },
] as const;

export const REPORT_PRESETS = [
  {
    id: "performance",
    name: "Campaign performance",
    description: "Delivery, CTR, STOP, and profit by campaign",
    metrics: ["messagesSent", "deliveryRate", "ctr", "stopRate", "netProfit"],
    sections: { kpiSummary: true, campaigns: true, phoneNumbers: false, platforms: false, creatives: false },
  },
  {
    id: "compliance",
    name: "Compliance & risk",
    description: "Compliance scores and STOP-focused metrics",
    metrics: ["stopRate", "complianceScore", "deliveryRate"],
    sections: { kpiSummary: true, campaigns: true, phoneNumbers: true, platforms: true, creatives: true },
  },
  {
    id: "executive",
    name: "Executive summary",
    description: "High-level KPIs and profitability rollup",
    metrics: ["netProfit", "deliveryRate", "stopRate", "performanceScore"],
    sections: { kpiSummary: true, campaigns: true, phoneNumbers: false, platforms: true, creatives: false },
    groupBy: "client" as "campaign" | "client" | "vertical" | "platform",
  },
] as const;
