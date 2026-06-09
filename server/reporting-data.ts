import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH = path.join(__dirname, "reporting_data.csv");

export type ReportingRow = {
  dropId: string;
  date: string;
  platform: string;
  account: string;
  creative: string;
  friendlyFrom: string;
  audience: string;
  notes: string;
  landingPage: string;
  sends: number;
  delivered: number;
  hardBounce: number;
  softBounce: number;
  clicks: number;
  unsubs: number;
  spend: number;
  clientLeads: number;
  revenue: number;
  introLeads: number;
  meetingLeads: number;
  totalReply: number;
  gaClicks: number;
};

export type ReportingCampaignRow = {
  id: string;
  name: string;
  client: string;
  vertical: string;
  platform: string;
  status: "Healthy" | "Warning" | "Critical";
  messagesSent: number;
  delivered: number;
  deliveryRate: number;
  ctr: number;
  conversionRate: number;
  stopRate: number;
  netProfit: number;
  revenue: number;
  spend: number;
  clientLeads: number;
  performanceScore: number;
  complianceScore: number;
};

export type ReportingFilters = {
  from?: string;
  to?: string;
  platform?: string;
  account?: string;
  audience?: string;
};

let cachedRows: ReportingRow[] | null = null;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function num(v: string) {
  const n = parseFloat(v.replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function loadReportingRows(): ReportingRow[] {
  if (cachedRows) return cachedRows;
  const raw = fs.readFileSync(CSV_PATH, "utf-8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const rows: ReportingRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const c = parseCsvLine(lines[i]);
    if (c.length < 16) continue;
    rows.push({
      dropId: c[0]?.trim() ?? "",
      date: c[1]?.trim() ?? "",
      platform: c[2]?.trim() || "Unknown",
      account: c[3]?.trim() || "Unknown",
      creative: c[4]?.trim() ?? "",
      friendlyFrom: c[5]?.trim() ?? "",
      audience: c[6]?.trim() || "General",
      notes: c[7]?.trim() ?? "",
      landingPage: c[8]?.trim() ?? "",
      sends: num(c[9] ?? "0"),
      delivered: num(c[10] ?? "0"),
      hardBounce: num(c[11] ?? "0"),
      softBounce: num(c[12] ?? "0"),
      clicks: num(c[13] ?? "0"),
      unsubs: num(c[14] ?? "0"),
      spend: num(c[15] ?? "0"),
      clientLeads: num(c[16] ?? "0"),
      revenue: num(c[18] ?? "0"),
      introLeads: num(c[24] ?? "0"),
      meetingLeads: num(c[25] ?? "0"),
      totalReply: num(c[33] ?? "0"),
      gaClicks: num(c[39] ?? "0"),
    });
  }
  cachedRows = rows;
  return rows;
}

export function getReportingDateRange() {
  const dates = loadReportingRows().map((r) => r.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  const sorted = [...dates].sort();
  return {
    from: sorted[0] ?? "",
    to: sorted[sorted.length - 1] ?? "",
    dropCount: loadReportingRows().length,
  };
}

export function filterReportingRows(filters: ReportingFilters): ReportingRow[] {
  return loadReportingRows().filter((r) => {
    if (!r.date) return false;
    if (filters.from && r.date < filters.from) return false;
    if (filters.to && r.date > filters.to) return false;
    if (filters.platform && filters.platform !== "All" && r.platform !== filters.platform) return false;
    if (filters.account && filters.account !== "All" && r.account !== filters.account) return false;
    if (filters.audience && filters.audience !== "All" && r.audience !== filters.audience) return false;
    return true;
  });
}

function statusFromStopRate(stopRate: number): "Healthy" | "Warning" | "Critical" {
  if (stopRate >= 8) return "Critical";
  if (stopRate >= 4) return "Warning";
  return "Healthy";
}

export function rowToCampaign(r: ReportingRow): ReportingCampaignRow {
  const sends = r.sends || r.delivered || 1;
  const delivered = r.delivered || 0;
  const deliveryRate = sends > 0 ? (delivered / sends) * 100 : 0;
  const ctr = delivered > 0 ? (r.clicks / delivered) * 100 : 0;
  const stopRate = delivered > 0 ? (r.unsubs / delivered) * 100 : 0;
  const conversionRate = delivered > 0 ? (r.clientLeads / delivered) * 100 : 0;
  const netProfit = r.revenue - r.spend;
  const performanceScore = Math.min(
    100,
    Math.round(deliveryRate * 0.35 + ctr * 4 + conversionRate * 2 + Math.max(0, 20 - stopRate * 2)),
  );
  const complianceScore = Math.min(100, Math.round(100 - stopRate * 8 - (r.hardBounce / sends) * 100 * 0.5));
  const label = r.notes ? `${r.dropId} · ${r.notes}` : `${r.dropId} · ${r.audience}`;

  return {
    id: r.dropId,
    name: label.slice(0, 80),
    client: r.account,
    vertical: r.audience,
    platform: r.platform,
    status: statusFromStopRate(stopRate),
    messagesSent: r.sends,
    delivered,
    deliveryRate: +deliveryRate.toFixed(2),
    ctr: +ctr.toFixed(2),
    conversionRate: +conversionRate.toFixed(2),
    stopRate: +stopRate.toFixed(2),
    netProfit: +netProfit.toFixed(2),
    revenue: +r.revenue.toFixed(2),
    spend: +r.spend.toFixed(2),
    clientLeads: r.clientLeads,
    performanceScore,
    complianceScore,
  };
}

export function getReportingCampaigns(filters: ReportingFilters): ReportingCampaignRow[] {
  return filterReportingRows(filters).map(rowToCampaign);
}

export function getReportingKpis(filters: ReportingFilters) {
  const rows = filterReportingRows(filters);
  const totalSent = rows.reduce((s, r) => s + r.sends, 0);
  const totalDelivered = rows.reduce((s, r) => s + r.delivered, 0);
  const totalClicks = rows.reduce((s, r) => s + r.clicks, 0);
  const totalUnsubs = rows.reduce((s, r) => s + r.unsubs, 0);
  const totalSpend = rows.reduce((s, r) => s + r.spend, 0);
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalLeads = rows.reduce((s, r) => s + r.clientLeads, 0);
  const netProfit = totalRevenue - totalSpend;

  const deliveryRate = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0;
  const ctr = totalDelivered > 0 ? (totalClicks / totalDelivered) * 100 : 0;
  const stopRate = totalDelivered > 0 ? (totalUnsubs / totalDelivered) * 100 : 0;
  const conversionRate = totalDelivered > 0 ? (totalLeads / totalDelivered) * 100 : 0;
  const roas = totalSpend > 0 ? totalRevenue / totalSpend : 0;

  const campaigns = rows.map(rowToCampaign);
  const healthy = campaigns.filter((c) => c.status === "Healthy").length;
  const campaignHealth = Math.round((healthy / Math.max(1, campaigns.length)) * 100);

  return {
    messagesSent: totalSent,
    delivered: totalDelivered,
    clicks: totalClicks,
    unsubs: totalUnsubs,
    spend: +totalSpend.toFixed(2),
    revenue: +totalRevenue.toFixed(2),
    netProfit: +netProfit.toFixed(2),
    clientLeads: totalLeads,
    deliveryRate: +deliveryRate.toFixed(1),
    ctr: +ctr.toFixed(2),
    stopRate: +stopRate.toFixed(2),
    conversionRate: +conversionRate.toFixed(2),
    roas: +roas.toFixed(2),
    campaignHealth,
    dropCount: rows.length,
    complianceRisk: Math.round(100 - campaignHealth * 0.65),
  };
}

export function getReportingTrend(filters: ReportingFilters) {
  const byDate = new Map<string, ReportingRow[]>();
  for (const r of filterReportingRows(filters)) {
    if (!byDate.has(r.date)) byDate.set(r.date, []);
    byDate.get(r.date)!.push(r);
  }
  const dates = [...byDate.keys()].sort();
  return dates.map((date, i) => {
    const day = byDate.get(date)!;
    const sent = day.reduce((s, r) => s + r.sends, 0);
    const delivered = day.reduce((s, r) => s + r.delivered, 0);
    const clicks = day.reduce((s, r) => s + r.clicks, 0);
    const unsubs = day.reduce((s, r) => s + r.unsubs, 0);
    const revenue = day.reduce((s, r) => s + r.revenue, 0);
    const spend = day.reduce((s, r) => s + r.spend, 0);
    return {
      day: i + 1,
      date: date.slice(5),
      delivery: sent > 0 ? +((delivered / sent) * 100).toFixed(2) : 0,
      ctr: delivered > 0 ? +((clicks / delivered) * 100).toFixed(2) : 0,
      conversion: delivered > 0 ? +((day.reduce((s, r) => s + r.clientLeads, 0) / delivered) * 100).toFixed(2) : 0,
      stop: delivered > 0 ? +((unsubs / delivered) * 100).toFixed(2) : 0,
      profit: Math.round(revenue - spend),
      revenue: +revenue.toFixed(2),
      spend: +spend.toFixed(2),
      sends: sent,
      leads: day.reduce((s, r) => s + r.clientLeads, 0),
    };
  });
}

export function getReportingSummary(filters: ReportingFilters = {}) {
  const range = getReportingDateRange();
  const effectiveFilters = {
    from: filters.from ?? range.from,
    to: filters.to ?? range.to,
    ...filters,
  };
  const kpis = getReportingKpis(effectiveFilters);
  const trend = getReportingTrend(effectiveFilters);
  const platforms = [...new Set(loadReportingRows().map((r) => r.platform))].sort();
  const accounts = [...new Set(loadReportingRows().map((r) => r.account))].sort();

  const byAccount = new Map<string, { revenue: number; spend: number; leads: number }>();
  for (const r of filterReportingRows(effectiveFilters)) {
    const cur = byAccount.get(r.account) ?? { revenue: 0, spend: 0, leads: 0 };
    cur.revenue += r.revenue;
    cur.spend += r.spend;
    cur.leads += r.clientLeads;
    byAccount.set(r.account, cur);
  }
  const topAccounts = [...byAccount.entries()]
    .map(([account, v]) => ({
      account,
      revenue: +v.revenue.toFixed(2),
      spend: +v.spend.toFixed(2),
      profit: +(v.revenue - v.spend).toFixed(2),
      leads: v.leads,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    source: "reporting_data.csv",
    dateRange: range,
    activeRange: { from: effectiveFilters.from, to: effectiveFilters.to },
    kpis,
    trend,
    platforms,
    accounts,
    topAccounts,
    recentDrops: filterReportingRows(effectiveFilters)
      .slice(0, 8)
      .map((r) => ({
        dropId: r.dropId,
        date: r.date,
        platform: r.platform,
        account: r.account,
        audience: r.audience,
        sends: r.sends,
        revenue: r.revenue,
        leads: r.clientLeads,
      })),
  };
}

export function buildStandardReportPayload(
  reportType: string,
  filters: ReportingFilters = {},
): Record<string, unknown> {
  const range = getReportingDateRange();
  const f = { from: filters.from ?? range.from, to: filters.to ?? range.to, ...filters };
  const rows = filterReportingRows(f);
  const kpis = getReportingKpis(f);

  const meta = {
    source: "reporting_data.csv",
    reportType,
    dateFrom: f.from,
    dateTo: f.to,
    generatedAt: new Date().toISOString(),
    rowCount: rows.length,
  };

  switch (reportType) {
    case "profitability": {
      const byAccount = new Map<string, ReportingRow[]>();
      for (const r of rows) {
        if (!byAccount.has(r.account)) byAccount.set(r.account, []);
        byAccount.get(r.account)!.push(r);
      }
      const accounts = [...byAccount.entries()].map(([account, items]) => {
        const revenue = items.reduce((s, r) => s + r.revenue, 0);
        const spend = items.reduce((s, r) => s + r.spend, 0);
        const leads = items.reduce((s, r) => s + r.clientLeads, 0);
        return {
          account,
          drops: items.length,
          revenue: +revenue.toFixed(2),
          spend: +spend.toFixed(2),
          netProfit: +(revenue - spend).toFixed(2),
          clientLeads: leads,
          roas: spend > 0 ? +(revenue / spend).toFixed(2) : 0,
        };
      });
      return { meta, kpiSummary: kpis, accounts: accounts.sort((a, b) => b.netProfit - a.netProfit) };
    }
    case "platform": {
      const byPlatform = new Map<string, ReportingRow[]>();
      for (const r of rows) {
        if (!byPlatform.has(r.platform)) byPlatform.set(r.platform, []);
        byPlatform.get(r.platform)!.push(r);
      }
      const platforms = [...byPlatform.entries()].map(([platform, items]) => {
        const sent = items.reduce((s, r) => s + r.sends, 0);
        const delivered = items.reduce((s, r) => s + r.delivered, 0);
        const clicks = items.reduce((s, r) => s + r.clicks, 0);
        const unsubs = items.reduce((s, r) => s + r.unsubs, 0);
        const revenue = items.reduce((s, r) => s + r.revenue, 0);
        const spend = items.reduce((s, r) => s + r.spend, 0);
        return {
          platform,
          drops: items.length,
          sends: sent,
          delivered,
          deliveryRate: sent > 0 ? +((delivered / sent) * 100).toFixed(2) : 0,
          ctr: delivered > 0 ? +((clicks / delivered) * 100).toFixed(2) : 0,
          stopRate: delivered > 0 ? +((unsubs / delivered) * 100).toFixed(2) : 0,
          revenue: +revenue.toFixed(2),
          spend: +spend.toFixed(2),
          netProfit: +(revenue - spend).toFixed(2),
        };
      });
      return { meta, kpiSummary: kpis, platforms: platforms.sort((a, b) => b.revenue - a.revenue) };
    }
    case "creative": {
      const byCreative = new Map<string, ReportingRow[]>();
      for (const r of rows) {
        const key = r.creative.slice(0, 60) || "(no copy)";
        if (!byCreative.has(key)) byCreative.set(key, []);
        byCreative.get(key)!.push(r);
      }
      const creatives = [...byCreative.entries()].map(([creative, items]) => {
        const delivered = items.reduce((s, r) => s + r.delivered, 0);
        const clicks = items.reduce((s, r) => s + r.clicks, 0);
        const unsubs = items.reduce((s, r) => s + r.unsubs, 0);
        const leads = items.reduce((s, r) => s + r.clientLeads, 0);
        return {
          creative,
          drops: items.length,
          ctr: delivered > 0 ? +((clicks / delivered) * 100).toFixed(2) : 0,
          stopRate: delivered > 0 ? +((unsubs / delivered) * 100).toFixed(2) : 0,
          clientLeads: leads,
          revenue: +items.reduce((s, r) => s + r.revenue, 0).toFixed(2),
        };
      });
      return { meta, kpiSummary: kpis, creatives: creatives.sort((a, b) => b.clientLeads - a.clientLeads).slice(0, 50) };
    }
    case "phone": {
      const byPhone = new Map<string, ReportingRow[]>();
      for (const r of rows) {
        const key = r.friendlyFrom || "(unknown)";
        if (!byPhone.has(key)) byPhone.set(key, []);
        byPhone.get(key)!.push(r);
      }
      const phoneNumbers = [...byPhone.entries()].map(([number, items]) => {
        const delivered = items.reduce((s, r) => s + r.delivered, 0);
        const unsubs = items.reduce((s, r) => s + r.unsubs, 0);
        return {
          number,
          drops: items.length,
          sends: items.reduce((s, r) => s + r.sends, 0),
          stopRate: delivered > 0 ? +((unsubs / delivered) * 100).toFixed(2) : 0,
          note: "Reputation scoring uses mock thresholds; send metrics from CSV.",
        };
      });
      return { meta, kpiSummary: kpis, phoneNumbers: phoneNumbers.sort((a, b) => b.drops - a.drops).slice(0, 30) };
    }
    case "compliance": {
      const campaigns = getReportingCampaigns(f).map((c) => ({
        dropId: c.id,
        campaign: c.name,
        stopRate: c.stopRate,
        deliveryRate: c.deliveryRate,
        complianceScore: c.complianceScore,
        status: c.status,
        note: "Compliance API fields mocked; STOP and delivery from CSV.",
      }));
      return {
        meta,
        kpiSummary: { ...kpis, note: "Carrier/TCPA detail remains mock until Compliance API is connected." },
        campaigns: campaigns.filter((c) => c.stopRate >= 3 || c.status !== "Healthy").slice(0, 100),
      };
    }
    case "daily": {
      const trend = getReportingTrend(f);
      const last7 = trend.slice(-7);
      return { meta, kpiSummary: kpis, dailyTrend: last7 };
    }
    case "campaign": {
      const byDrop = rows.map((r) => {
        const c = rowToCampaign(r);
        return {
          dropId: r.dropId,
          date: r.date,
          notes: r.notes,
          audience: r.audience,
          platform: r.platform,
          account: r.account,
          sends: r.sends,
          delivered: r.delivered,
          clicks: r.clicks,
          clientLeads: r.clientLeads,
          revenue: c.revenue,
          spend: c.spend,
          netProfit: c.netProfit,
        };
      });
      return { meta, kpiSummary: kpis, drops: byDrop };
    }
    case "performance":
    default: {
      return {
        meta,
        kpiSummary: kpis,
        campaigns: getReportingCampaigns(f).map((c) => ({
          dropId: c.id,
          campaign: c.name,
          client: c.client,
          platform: c.platform,
          audience: c.vertical,
          messagesSent: c.messagesSent,
          delivered: c.delivered,
          deliveryRate: c.deliveryRate,
          ctr: c.ctr,
          stopRate: c.stopRate,
          conversionRate: c.conversionRate,
          revenue: c.revenue,
          spend: c.spend,
          netProfit: c.netProfit,
          clientLeads: c.clientLeads,
          status: c.status,
        })),
      };
    }
  }
}
