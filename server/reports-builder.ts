import type { CustomReportConfig } from "./report-types.js";

type Campaign = {
  id: string;
  name: string;
  client: string;
  vertical: string;
  platform: string;
  status: string;
  messagesSent: number;
  delivered: number;
  deliveryRate: number;
  ctr: number;
  conversionRate: number;
  stopRate: number;
  netProfit: number;
  revenue?: number;
  spend?: number;
  clientLeads?: number;
  performanceScore: number;
  complianceScore: number;
};

const METRIC_KEYS = [
  "messagesSent",
  "delivered",
  "deliveryRate",
  "ctr",
  "conversionRate",
  "stopRate",
  "netProfit",
  "revenue",
  "spend",
  "clientLeads",
  "performanceScore",
  "complianceScore",
] as const;

const METRIC_LABELS: Record<string, string> = {
  messagesSent: "Messages sent",
  delivered: "Delivered",
  deliveryRate: "Delivery rate (%)",
  ctr: "CTR (%)",
  conversionRate: "Conversion rate (%)",
  stopRate: "STOP rate (%)",
  netProfit: "Net profit ($)",
  revenue: "Revenue ($)",
  spend: "Spend ($)",
  clientLeads: "Client leads",
  performanceScore: "Performance score",
  complianceScore: "Compliance score",
};

export function buildCustomReportPayload(
  config: CustomReportConfig,
  campaigns: Campaign[],
  extras: {
    phoneNumbers?: Record<string, unknown>[];
    platforms?: Record<string, unknown>[];
    creatives?: Record<string, unknown>[];
    kpis?: Record<string, unknown>;
  },
) {
  const metrics = config.metrics.length > 0 ? config.metrics : [...METRIC_KEYS];
  const sections: Record<string, unknown> = {
    meta: {
      title: config.title,
      dateFrom: config.dateFrom,
      dateTo: config.dateTo,
      generatedAt: new Date().toISOString(),
      groupBy: config.groupBy ?? "campaign",
      filters: config.filters ?? {},
    },
  };

  if (config.sections.kpiSummary && extras.kpis) {
    sections.kpiSummary = extras.kpis;
  }

  if (config.sections.campaigns) {
    const rows = campaigns.map((c) => {
      const row: Record<string, string | number> = {
        campaign: c.name,
        client: c.client,
        vertical: c.vertical,
        platform: c.platform,
        status: c.status,
      };
      for (const m of metrics) {
        if (m in c) row[m] = (c as Record<string, number>)[m];
      }
      return row;
    });

    if (config.groupBy === "client") {
      sections.campaigns = groupCampaignRows(rows, "client");
    } else if (config.groupBy === "vertical") {
      sections.campaigns = groupCampaignRows(rows, "vertical");
    } else if (config.groupBy === "platform") {
      sections.campaigns = groupCampaignRows(rows, "platform");
    } else {
      sections.campaigns = rows;
    }
  }

  if (config.sections.phoneNumbers && extras.phoneNumbers) {
    sections.phoneNumbers = extras.phoneNumbers;
  }
  if (config.sections.platforms && extras.platforms) {
    sections.platforms = extras.platforms;
  }
  if (config.sections.creatives && extras.creatives) {
    sections.creatives = extras.creatives;
  }

  return sections;
}

function groupCampaignRows(rows: Record<string, string | number>[], key: string) {
  const groups: Record<string, Record<string, string | number>[]> = {};
  for (const row of rows) {
    const g = String(row[key]);
    if (!groups[g]) groups[g] = [];
    groups[g].push(row);
  }
  return Object.entries(groups).map(([name, items]) => ({ group: name, count: items.length, items }));
}

export function formatReportContent(
  payload: Record<string, unknown>,
  format: "csv" | "json" | "pdf",
  title: string,
): string {
  if (format === "json") return JSON.stringify(payload, null, 2);

  if (format === "pdf") {
    const lines = [
      `Alyson SMS Analyst — ${title}`,
      `Generated: ${new Date().toISOString()}`,
      "",
    ];
    if (payload.kpiSummary) {
      lines.push("=== KPI Summary ===");
      for (const [k, v] of Object.entries(payload.kpiSummary as Record<string, unknown>)) {
        lines.push(`${k}: ${v}`);
      }
      lines.push("");
    }
    appendSectionText(lines, "Campaigns", payload.campaigns);
    appendSectionText(lines, "Drops", payload.drops);
    appendSectionText(lines, "Daily trend", payload.dailyTrend);
    appendSectionText(lines, "Accounts", payload.accounts);
    appendSectionText(lines, "Phone numbers", payload.phoneNumbers);
    appendSectionText(lines, "Platforms", payload.platforms);
    appendSectionText(lines, "Creatives", payload.creatives);
    return lines.join("\n");
  }

  // CSV — flatten campaigns first, then optional sections
  const csvParts: string[] = [];
  if (payload.kpiSummary) {
    csvParts.push("KPI Summary");
    csvParts.push(objectToCsv([payload.kpiSummary as Record<string, unknown>]));
    csvParts.push("");
  }
  if (payload.campaigns) {
    csvParts.push("Campaigns");
    csvParts.push(flattenToCsv(payload.campaigns));
    csvParts.push("");
  }
  if (payload.drops) {
    csvParts.push("Drops");
    csvParts.push(flattenToCsv(payload.drops));
    csvParts.push("");
  }
  if (payload.dailyTrend) {
    csvParts.push("Daily Trend");
    csvParts.push(flattenToCsv(payload.dailyTrend));
    csvParts.push("");
  }
  if (payload.accounts) {
    csvParts.push("Accounts");
    csvParts.push(flattenToCsv(payload.accounts));
    csvParts.push("");
  }
  if (payload.phoneNumbers) {
    csvParts.push("Phone Numbers");
    csvParts.push(flattenToCsv(payload.phoneNumbers));
    csvParts.push("");
  }
  if (payload.platforms) {
    csvParts.push("Platforms");
    csvParts.push(flattenToCsv(payload.platforms));
  }
  return csvParts.join("\n").trim();
}

function appendSectionText(lines: string[], title: string, data: unknown) {
  if (!data) return;
  lines.push(`=== ${title} ===`);
  if (Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === "object" && item && "group" in item) {
        lines.push(`Group: ${(item as { group: string }).group}`);
        for (const sub of (item as { items: unknown[] }).items) {
          lines.push(JSON.stringify(sub));
        }
      } else {
        lines.push(JSON.stringify(item));
      }
    }
  }
  lines.push("");
}

function flattenToCsv(data: unknown): string {
  const rows = flattenRows(data);
  if (rows.length === 0) return "";
  const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsv(String(row[h] ?? ""))).join(","));
  }
  return lines.join("\n");
}

function flattenRows(data: unknown): Record<string, unknown>[] {
  if (!Array.isArray(data)) return [];
  const out: Record<string, unknown>[] = [];
  for (const item of data) {
    if (item && typeof item === "object" && "items" in item && Array.isArray((item as { items: unknown[] }).items)) {
      out.push(...((item as { items: Record<string, unknown>[] }).items));
    } else if (item && typeof item === "object") {
      out.push(item as Record<string, unknown>);
    }
  }
  return out;
}

function objectToCsv(rows: Record<string, unknown>[]) {
  const headers = Object.keys(rows[0] ?? {});
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escapeCsv(String(r[h] ?? ""))).join(","))].join("\n");
}

function escapeCsv(v: string) {
  if (v.includes(",") || v.includes('"') || v.includes("\n")) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export { METRIC_LABELS, METRIC_KEYS };
