import { isSupabaseConfigured } from "./supabase.js";
import { getDb } from "./db.js";
import { seedDatabase } from "./seed.js";
import * as sqlite from "./mappers.js";
import * as sb from "./supabase-repo.js";

export type DateRange = { from?: string; to?: string };

export function getBackend(): "supabase" | "sqlite" {
  if (isSupabaseConfigured()) return "supabase";
  return "sqlite";
}

export async function ensureSeeded() {
  const { seedUsersIfEmpty } = await import("./users.js");
  const { seedNotificationsIfEmpty } = await import("./notifications.js");
  if (getBackend() === "supabase") {
    if (await sb.sbIsEmpty()) {
      const { seedSupabase } = await import("./seed-supabase.js");
      await seedSupabase();
    }
  } else {
    seedDatabase();
  }
  await seedUsersIfEmpty();
  await seedNotificationsIfEmpty();
}

export async function getOverview(range?: DateRange) {
  if (getBackend() === "supabase") return sb.sbGetOverview(range);
  return sqlite.getOverview(getDb(), range);
}

export async function getCampaigns(filters?: { status?: string; vertical?: string }, range?: DateRange) {
  if (getBackend() === "supabase") return sb.sbGetCampaigns(filters, range);
  return sqlite.getCampaigns(getDb(), filters);
}

export async function getCampaignById(id: string, range?: DateRange) {
  if (getBackend() === "supabase") return sb.sbGetCampaignById(id, range);
  return sqlite.getCampaignById(getDb(), id);
}

export async function createCampaign(body: Parameters<typeof sb.sbCreateCampaign>[0]) {
  if (getBackend() === "supabase") return sb.sbCreateCampaign(body);
  const db = getDb();
  const count = (db.prepare("SELECT COUNT(*) as c FROM campaigns").get() as { c: number }).c;
  const id = `c_${count + 1}`;
  db.prepare(
    `INSERT INTO campaigns (campaign_id, campaign_name, client_id, vertical, platform_id, phone_number_id, audience, landing_page, status, performance_score, compliance_score)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 75, 80)`,
  ).run(id, body.campaignName, body.clientId, body.vertical, body.platformId, body.phoneNumberId, body.audience ?? null, body.landingPage ?? null);
  db.prepare(
    `INSERT INTO campaign_sends (campaign_id, send_number, creative_id, platform_id, sent_at, sends, delivered, net_profit, revenue, cost)
     VALUES (?, 1, ?, ?, datetime('now'), 0, 0, 0, 0, 0)`,
  ).run(id, body.creativeId, body.platformId);
  return sqlite.getCampaignById(db, id);
}

export async function updateCampaignStatus(id: string, status: string) {
  if (getBackend() === "supabase") return sb.sbUpdateCampaign(id, { status });
  const db = getDb();
  db.prepare("UPDATE campaigns SET status = ?, updated_at = datetime('now') WHERE campaign_id = ?").run(status, id);
  return sqlite.getCampaignById(db, id);
}

export async function getPhoneNumbers() {
  if (getBackend() === "supabase") return sb.sbGetPhoneNumbers();
  return sqlite.getPhoneNumbers(getDb());
}

export async function getPlatforms() {
  if (getBackend() === "supabase") return sb.sbGetPlatforms();
  return sqlite.getPlatforms(getDb());
}

export async function getCreatives() {
  if (getBackend() === "supabase") return sb.sbGetCreatives();
  return sqlite.getCreatives(getDb());
}

export async function getClients() {
  if (getBackend() === "supabase") return sb.sbGetClients();
  const db = getDb();
  return db.prepare("SELECT client_id as id, client_name as name, vertical, account_status as accountStatus FROM clients").all();
}

export async function getRecommendations() {
  if (getBackend() === "supabase") return sb.sbGetRecommendations();
  return sqlite.getRecommendations(getDb());
}

export async function patchRecommendation(id: string, status: string) {
  const numId = Number(id.replace("r_", ""));
  if (getBackend() === "supabase") {
    const statusDb: Record<string, string> = { Pending: "pending", Approved: "approved", Rejected: "rejected", Review: "mark_for_review" };
    await sb.sbPatchRecommendation(numId, statusDb[status] ?? status);
    return sb.sbGetRecommendations();
  }
  const db = getDb();
  const statusMap: Record<string, string> = { Pending: "pending", Approved: "approved", Rejected: "rejected", Review: "mark_for_review" };
  db.prepare("UPDATE ai_recommendations SET status = ?, approval_timestamp = datetime('now') WHERE recommendation_id = ?").run(
    statusMap[status] ?? status,
    numId,
  );
  return sqlite.getRecommendations(db);
}

export async function getCompliance(campaignId: string) {
  if (getBackend() === "supabase") {
    const { getSupabase } = await import("./supabase.js");
    const { data: check } = await getSupabase()
      .from("compliance_check_results")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("checked_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return buildCompliancePayload(campaignId, check as Record<string, unknown> | null);
  }
  return sqlite.getCompliance(getDb(), campaignId);
}

function buildCompliancePayload(campaignId: string, check: Record<string, unknown> | null) {
  const criteria = [
    { label: "Company readiness", score: 92, status: "Approved", source: "Alyson Compliance API" },
    { label: "Landing page QA", score: 88, status: "Approved", source: "Alyson Compliance API" },
    { label: "Consent QA", score: 76, status: "Needs Review", source: "Alyson Compliance API" },
    { label: "Vendor / KYC readiness", score: 95, status: "Approved", source: "Alyson Compliance API" },
    { label: "Message copy risk", score: 64, status: "Warning", source: "Internal" },
    { label: "Carrier filtering risk", score: 71, status: "Warning", source: "Internal" },
    { label: "TCPA / consent risk", score: 84, status: "Safe", source: "Internal" },
  ];
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const toneFor = (r: string) => (r === "high" ? "destructive" : r === "medium" ? "warning" : "success");
  const riskBreakdown = check
    ? [
        { label: "STOP rate risk", value: cap(String(check.stop_rate_risk)), tone: toneFor(String(check.stop_rate_risk)) },
        { label: "Spam complaint risk", value: cap(String(check.spam_complaint_risk)), tone: toneFor(String(check.spam_complaint_risk)) },
        { label: "Carrier filtering risk", value: cap(String(check.carrier_filtering_risk)), tone: toneFor(String(check.carrier_filtering_risk)) },
        { label: "TCPA / consent risk", value: cap(String(check.tcpa_consent_risk)), tone: toneFor(String(check.tcpa_consent_risk)) },
        { label: "Message copy risk", value: cap(String(check.copy_risk)), tone: toneFor(String(check.copy_risk)) },
      ]
    : [];
  let requiredFixes: string[] = [];
  if (check?.required_fixes) {
    requiredFixes = Array.isArray(check.required_fixes) ? (check.required_fixes as string[]) : JSON.parse(String(check.required_fixes));
  }
  const canSendRaw = String(check?.can_send ?? "yes");
  const canSend = canSendRaw === "no" ? "No" : canSendRaw === "needs_review" ? "Needs Review" : "Yes";
  return { criteria, riskBreakdown, requiredFixes, canSend, campaignId };
}

export async function getSettings() {
  if (getBackend() === "supabase") {
    const { data } = await import("./supabase.js").then((m) => m.getSupabase().from("app_settings").select("key, value"));
    return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  }
  return sqlite.getSettings(getDb());
}

export async function updateSettings(body: Record<string, string>) {
  if (getBackend() === "supabase") {
    const sbClient = (await import("./supabase.js")).getSupabase();
    for (const [k, v] of Object.entries(body)) {
      await sbClient.from("app_settings").upsert({ key: k, value: v });
    }
    return getSettings();
  }
  const db = getDb();
  const upsert = db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(body)) upsert.run(k, v);
  return sqlite.getSettings(db);
}

export async function getReports() {
  if (getBackend() === "supabase") {
    const { data } = await import("./supabase.js").then((m) =>
      m.getSupabase().from("reports").select("report_id, title, description, report_type, generated_at").order("generated_at", { ascending: false }),
    );
    return (data ?? []).map((r) => ({
      id: r.report_id,
      title: r.title,
      description: r.description,
      type: r.report_type,
      generatedAt: r.generated_at,
    }));
  }
  return sqlite.getReports(getDb());
}

export async function createCustomReport(config: import("./report-types.js").CustomReportConfig) {
  const {
    getReportingCampaigns,
    getReportingKpis,
    buildStandardReportPayload,
  } = await import("./reporting-data.js");

  const reportingFilters = { from: config.dateFrom, to: config.dateTo };
  let campaigns = getReportingCampaigns(reportingFilters);

  if (config.filters.vertical && config.filters.vertical !== "All") {
    campaigns = campaigns.filter(
      (c) => c.vertical === config.filters.vertical || c.vertical.includes(config.filters.vertical!),
    );
  }
  if (config.filters.status && config.filters.status !== "All") {
    campaigns = campaigns.filter((c) => c.status === config.filters.status);
  }
  if (config.filters.clientId) {
    const clients = await getClients();
    const client = clients.find((c) => c.id === config.filters.clientId);
    if (client) campaigns = campaigns.filter((c) => c.client === client.name);
  }
  if (config.filters.account && config.filters.account !== "All") {
    campaigns = campaigns.filter((c) => c.client === config.filters.account);
  }

  const standard = buildStandardReportPayload("performance", reportingFilters);
  const { buildCustomReportPayload } = await import("./reports-builder.js");
  const payload = buildCustomReportPayload(config, campaigns, {
    kpis: config.sections.kpiSummary ? getReportingKpis(reportingFilters) : undefined,
    phoneNumbers: config.sections.phoneNumbers
      ? (standard.phoneNumbers as Record<string, unknown>[] | undefined)
      : undefined,
    platforms: config.sections.platforms
      ? (buildStandardReportPayload("platform", reportingFilters).platforms as Record<string, unknown>[] | undefined)
      : undefined,
    creatives: config.sections.creatives
      ? (buildStandardReportPayload("creative", reportingFilters).creatives as Record<string, unknown>[] | undefined)
      : undefined,
  });

  const description =
    config.description ??
    `Custom report · ${config.dateFrom} to ${config.dateTo} · ${config.format.toUpperCase()}`;

  if (getBackend() === "supabase") {
    const { getSupabase } = await import("./supabase.js");
    const { data, error } = await getSupabase()
      .from("reports")
      .insert({
        title: config.title,
        description,
        report_type: "custom",
        data_json: payload,
      })
      .select("report_id")
      .single();
    if (error) throw error;
    return { id: data!.report_id as number, title: config.title, description, payload };
  }

  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO reports (title, description, report_type, data_json) VALUES (?, ?, 'custom', ?)",
    )
    .run(config.title, description, JSON.stringify(payload));
  return {
    id: Number(result.lastInsertRowid),
    title: config.title,
    description,
    payload,
  };
}

export async function downloadReport(
  id: number,
  format: "csv" | "json" | "pdf",
  range?: DateRange,
) {
  let payload: Record<string, unknown> | null = null;
  let title = "Report";
  let reportType = "custom";

  if (getBackend() === "supabase") {
    const { getSupabase } = await import("./supabase.js");
    const { data, error } = await getSupabase().from("reports").select("*").eq("report_id", id).single();
    if (error || !data) throw new Error("Report not found");
    payload = data.data_json as Record<string, unknown> | null;
    title = data.title;
    reportType = data.report_type;
  } else {
    const db = getDb();
    const row = db.prepare("SELECT * FROM reports WHERE report_id = ?").get(id) as {
      title: string;
      report_type: string;
      data_json: string | null;
    } | undefined;
    if (!row) throw new Error("Report not found");
    title = row.title;
    reportType = row.report_type;
    payload = row.data_json ? (JSON.parse(row.data_json) as Record<string, unknown>) : null;
  }

  if (reportType !== "custom" || !payload) {
    const { buildStandardReportPayload } = await import("./reporting-data.js");
    payload = buildStandardReportPayload(reportType, { from: range?.from, to: range?.to });
  }

  const { formatReportContent } = await import("./reports-builder.js");
  return formatReportContent(payload ?? {}, format, title);
}

export async function getReportingSummary(range?: DateRange) {
  const { getReportingSummary: summary } = await import("./reporting-data.js");
  return summary({ from: range?.from, to: range?.to });
}

export function exportOverview(data: Awaited<ReturnType<typeof getOverview>>, format: "csv" | "json" | "pdf") {
  if (format === "json") {
    return JSON.stringify({ kpis: data.kpis, trend: data.trend, exportedAt: new Date().toISOString() }, null, 2);
  }
  if (format === "pdf") {
    return `Alyson SMS Analyst — Overview Export\nGenerated: ${new Date().toISOString()}\n\nMessages Sent: ${data.kpis.messagesSent}\nDelivery Rate: ${data.kpis.deliveryRate}%\nNet Profit: $${data.kpis.netProfit}\nSTOP Rate: ${data.kpis.stopRate}%\n`;
  }
  const lines = [
    "metric,value",
    `messagesSent,${data.kpis.messagesSent}`,
    `deliveryRate,${data.kpis.deliveryRate}`,
    `ctr,${data.kpis.ctr}`,
    `stopRate,${data.kpis.stopRate}`,
    `netProfit,${data.kpis.netProfit}`,
    `campaignHealth,${data.kpis.campaignHealth}`,
  ];
  return lines.join("\n");
}
