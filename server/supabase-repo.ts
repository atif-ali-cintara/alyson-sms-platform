import { getSupabase } from "./supabase.js";
import { mapCampaignRow } from "./mappers.js";

type DateRange = { from?: string; to?: string };

function inRange(dateStr: string | null | undefined, range?: DateRange): boolean {
  if (!range?.from && !range?.to) return true;
  if (!dateStr) return false;
  const d = dateStr.slice(0, 10);
  if (range.from && d < range.from) return false;
  if (range.to && d > range.to) return false;
  return true;
}

async function fetchCampaignRows() {
  const sb = getSupabase();
  const { data: campaigns, error } = await sb
    .from("campaigns")
    .select(
      `*, clients(client_name), platforms(platform_name), phone_numbers(phone_number_id, phone_number)`,
    )
    .order("campaign_name");
  if (error) throw error;
  return campaigns ?? [];
}

async function fetchSendsForCampaign(campaignId: string, range?: DateRange) {
  const sb = getSupabase();
  let q = sb.from("campaign_sends").select("*").eq("campaign_id", campaignId).order("send_number");
  if (range?.from) q = q.gte("sent_at", range.from);
  if (range?.to) q = q.lte("sent_at", `${range.to}T23:59:59`);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

function rowToCampaignShape(c: Record<string, unknown>, sends: Record<string, unknown>[]) {
  const client = c.clients as { client_name?: string } | null;
  const platform = c.platforms as { platform_name?: string } | null;
  const phone = c.phone_numbers as { phone_number_id?: number; phone_number?: string } | null;
  return mapCampaignRow(
    {
      ...c,
      client_name: client?.client_name,
      platform_name: platform?.platform_name,
      phone_number_id: phone?.phone_number_id ?? c.phone_number_id,
      phone_label: phone?.phone_number_id ? `PN-${String(phone.phone_number_id).padStart(3, "0")}` : null,
    },
    sends,
  );
}

export async function sbGetCampaigns(filters?: { status?: string; vertical?: string }, range?: DateRange) {
  const rows = await fetchCampaignRows();
  const result = [];
  for (const c of rows) {
    if (filters?.vertical && filters.vertical !== "All" && c.vertical !== filters.vertical) continue;
    const sends = await fetchSendsForCampaign(c.campaign_id, range);
    const mapped = rowToCampaignShape(c as Record<string, unknown>, sends);
    if (filters?.status && filters.status !== "All" && mapped.status !== filters.status) continue;
    result.push(mapped);
  }
  return result;
}

export async function sbGetCampaignById(id: string, range?: DateRange) {
  const sb = getSupabase();
  const { data: c, error } = await sb
    .from("campaigns")
    .select(`*, clients(client_name), platforms(platform_name), phone_numbers(phone_number_id, phone_number)`)
    .eq("campaign_id", id)
    .single();
  if (error || !c) return null;
  const sends = await fetchSendsForCampaign(id, range);
  return rowToCampaignShape(c as Record<string, unknown>, sends);
}

export async function sbGetOverview(range?: DateRange) {
  const campaigns = await sbGetCampaigns(undefined, range);
  const totalSent = campaigns.reduce((s, c) => s + c.messagesSent, 0);
  const totalDelivered = campaigns.reduce((s, c) => s + c.delivered, 0);
  const totalProfit = campaigns.reduce((s, c) => s + c.netProfit, 0);
  const avgDelivery = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0;
  const avgCtr = campaigns.length ? campaigns.reduce((s, c) => s + c.ctr, 0) / campaigns.length : 0;
  const avgConv = campaigns.length ? campaigns.reduce((s, c) => s + c.conversionRate, 0) / campaigns.length : 0;
  const avgStop = campaigns.length ? campaigns.reduce((s, c) => s + c.stopRate, 0) / campaigns.length : 0;
  const healthy = campaigns.filter((c) => c.status === "Healthy").length;
  const healthScore = Math.round((healthy / Math.max(1, campaigns.length)) * 100);

  const days = range?.from && range?.to
    ? Math.max(1, Math.ceil((new Date(range.to).getTime() - new Date(range.from).getTime()) / 86400000) + 1)
    : 30;

  const trend = Array.from({ length: Math.min(days, 90) }, (_, i) => {
    const r = ((i * 17 + 99) % 100) / 100;
    return {
      day: i + 1,
      date: range?.from
        ? new Date(new Date(range.from).getTime() + i * 86400000).toISOString().slice(5, 10)
        : new Date(Date.now() - (days - 1 - i) * 86400000).toISOString().slice(5, 10),
      delivery: +(91 + Math.sin(i / 4) * 2 + r * 1.4).toFixed(2),
      ctr: +(5.4 + Math.cos(i / 5) * 0.6 + r * 0.5).toFixed(2),
      conversion: +(1.8 + Math.sin(i / 6) * 0.3 + r * 0.2).toFixed(2),
      stop: +(1.0 + (i > days * 0.75 ? (i - days * 0.75) * 0.18 : 0) + r * 0.3).toFixed(2),
      profit: Math.round(8000 + Math.sin(i / 5) * 2400 + (r - 0.5) * 3000),
    };
  });

  const phoneNumbers = await sbGetPhoneNumbers();
  const platformList = await sbGetPlatforms();

  return {
    kpis: {
      messagesSent: totalSent,
      messagesSentDelta: 6.2,
      deliveryRate: +avgDelivery.toFixed(1),
      deliveryRateDelta: -0.4,
      ctr: +avgCtr.toFixed(1),
      ctrDelta: 0.8,
      conversionRate: +avgConv.toFixed(2),
      conversionRateDelta: 0.14,
      stopRate: +avgStop.toFixed(2),
      stopRateDelta: 18.0,
      netProfit: totalProfit,
      netProfitDelta: 12.4,
      campaignHealth: healthScore,
      complianceRisk: Math.round(100 - healthScore * 0.7),
    },
    trend,
    aiSummary: `Delivery ${avgDelivery.toFixed(1)}% across ${campaigns.length} campaigns (${range?.from ?? "last 30d"} – ${range?.to ?? "today"}). Net profit $${(totalProfit / 1000).toFixed(1)}k.`,
    campaigns,
    phoneNumbers,
    platformList,
  };
}

export async function sbGetPhoneNumbers() {
  const { data, error } = await getSupabase().from("phone_numbers").select("*").order("reputation_score", { ascending: false });
  if (error) throw error;
  const typeMap: Record<string, string> = { "10DLC": "10DLC", toll_free: "Toll-Free", short_code: "Short Code" };
  const statusMap: Record<string, string> = { active: "Active", warming: "Warming", paused: "Paused", at_risk: "At Risk" };
  return (data ?? []).map((r) => ({
    id: `pn_${r.phone_number_id}`,
    number: formatPhone(String(r.phone_number)),
    type: (typeMap[String(r.number_type)] ?? "Other") as "10DLC" | "Toll-Free" | "Short Code" | "Other",
    status: (statusMap[String(r.status)] ?? "Active") as "Active" | "Warming" | "Paused" | "At Risk",
    reputation: Math.round(Number(r.reputation_score ?? 0)),
    deliveryRate: +(Number(r.current_delivery_rate ?? 0)).toFixed(1),
    ctr: +(Number(r.current_ctr ?? 0)).toFixed(2),
    stopRate: +(Number(r.current_stop_rate ?? 0)).toFixed(2),
    complaintRate: +((Number(r.current_stop_rate ?? 0) * 0.1).toFixed(2)),
    recentVolume: Number(r.total_sends_last_30_days ?? 0),
    totalVolume: Number(r.total_sends_lifetime ?? 0),
    overuse: Boolean(r.overuse_flag),
    warmupPct: String(r.warm_up_stage) === "warming" ? 65 : 100,
    recommendedAction: String(r.recommended_action ?? "Continue"),
  }));
}

function formatPhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length >= 11) return `+1 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 11)}`;
  return p;
}

export async function sbGetPlatforms() {
  const { data, error } = await getSupabase().from("platforms").select("*").order("platform_name");
  if (error) throw error;
  const riskMap: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };
  return (data ?? []).map((r) => ({
    id: `pl_${r.platform_id}`,
    name: String(r.platform_name),
    deliveryRate: +(Number(r.avg_delivery_rate ?? 0)).toFixed(1),
    costPerMsg: Number(r.cost_per_sms ?? 0),
    compliancePerf: Math.round(Number(r.avg_compliance_score ?? 0)),
    profitability: Math.round(Number(r.avg_profitability ?? 0)),
    risk: (riskMap[String(r.risk_level ?? "low")] ?? "Low") as "Low" | "Medium" | "High",
    alerts: Math.floor(Number(r.avg_stop_rate ?? 0)),
    bestVerticals: String(r.best_verticals ?? "").split(",").filter(Boolean),
    bestAudiences: String(r.best_audience_types ?? "").split(",").filter(Boolean),
  }));
}

export async function sbGetCreatives() {
  const { data, error } = await getSupabase().from("creatives").select("*").order("creative_id");
  if (error) throw error;
  return (data ?? []).map((r) => {
    const flags: string[] = [];
    if (!r.has_stop_language) flags.push("Missing STOP");
    if (r.has_prohibited_words) flags.push("Prohibited words");
    if (r.has_misleading_claims) flags.push("Misleading claim");
    if (r.is_aggressive_copy) flags.push("Aggressive language");
    return {
      id: `cr_${r.creative_id}`,
      copy: String(r.message_body),
      theme: String(r.theme ?? ""),
      ctr: Number(r.avg_ctr ?? 0),
      replyRate: Number(r.avg_ctr ?? 0) * 0.3,
      conversionRate: Number(r.avg_conversion_rate ?? 0),
      stopRate: Number(r.avg_stop_rate ?? 0),
      riskScore: Math.round(Number(r.risk_score ?? 0)),
      complianceScore: Math.round(Number(r.compliance_score ?? 0)),
      length: Number(r.message_length_chars ?? 0),
      flags,
      aiCritique: String(r.ai_critique ?? ""),
      suggestion: String(r.suggested_variant ?? ""),
    };
  });
}

export async function sbGetClients() {
  const { data, error } = await getSupabase().from("clients").select("*").order("client_name");
  if (error) throw error;
  return (data ?? []).map((c) => ({
    id: c.client_id,
    name: c.client_name,
    vertical: c.vertical,
    accountStatus: c.account_status,
  }));
}

export async function sbCreateCampaign(body: {
  campaignName: string;
  clientId: number;
  vertical: string;
  platformId: number;
  phoneNumberId: number;
  creativeId: number;
  audience?: string;
  landingPage?: string;
}) {
  const sb = getSupabase();
  const { count } = await sb.from("campaigns").select("*", { count: "exact", head: true });
  const id = `c_${(count ?? 0) + 1}`;
  const { error: cErr } = await sb.from("campaigns").insert({
    campaign_id: id,
    campaign_name: body.campaignName,
    client_id: body.clientId,
    vertical: body.vertical,
    platform_id: body.platformId,
    phone_number_id: body.phoneNumberId,
    audience: body.audience ?? null,
    landing_page: body.landingPage ?? null,
    campaign_date: new Date().toISOString().slice(0, 10),
    status: "active",
    performance_score: 75,
    compliance_score: 80,
  });
  if (cErr) throw cErr;

  const { error: sErr } = await sb.from("campaign_sends").insert({
    campaign_id: id,
    send_number: 1,
    creative_id: body.creativeId,
    platform_id: body.platformId,
    sent_at: new Date().toISOString(),
    sends: 0,
    delivered: 0,
    delivery_rate: 0,
    net_profit: 0,
    revenue: 0,
    cost: 0,
  });
  if (sErr) throw sErr;

  return sbGetCampaignById(id);
}

export async function sbUpdateCampaign(id: string, patch: Record<string, unknown>) {
  const { error } = await getSupabase().from("campaigns").update({ ...patch, updated_at: new Date().toISOString() }).eq("campaign_id", id);
  if (error) throw error;
  return sbGetCampaignById(id);
}

export async function sbDeleteCampaign(id: string) {
  const sb = getSupabase();
  await sb.from("campaign_sends").delete().eq("campaign_id", id);
  const { error } = await sb.from("campaigns").delete().eq("campaign_id", id);
  if (error) throw error;
  return { ok: true };
}

export async function sbGetRecommendations() {
  const { data, error } = await getSupabase().from("ai_recommendations").select("*").order("confidence_score", { ascending: false });
  if (error) throw error;
  const recTypeMap: Record<string, string> = {
    pause_campaign: "Pause Campaign",
    continue_campaign: "Continue Campaign",
    rotate_number: "Rotate Phone Number",
    change_platform: "Change Platform",
    change_creative: "Change Creative",
    run_ab_test: "Run A/B Creative Test",
  };
  const statusMap: Record<string, string> = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    mark_for_review: "Review",
  };
  return (data ?? []).map((r) => ({
    id: `r_${r.recommendation_id}`,
    title: String(r.recommendation_title),
    type: (recTypeMap[String(r.recommendation_type)] ?? "Review Compliance") as never,
    confidence: Math.round(Number(r.confidence_score ?? 0)),
    expectedImpact: String(r.expected_impact ?? ""),
    risk: (String(r.risk_level ?? "low").charAt(0).toUpperCase() + String(r.risk_level ?? "low").slice(1)) as "Low" | "Medium" | "High",
    explanation: String(r.explanation ?? ""),
    metrics: (r.supporting_metrics as { label: string; value: string; tone?: string }[]) ?? [],
    status: (statusMap[String(r.status)] ?? "Pending") as "Pending" | "Approved" | "Rejected" | "Review",
    target: String(r.campaign_id ?? r.phone_number_id ?? ""),
  }));
}

export async function sbPatchRecommendation(id: number, status: string) {
  const sb = getSupabase();
  await sb
    .from("ai_recommendations")
    .update({ status: status.toLowerCase().replace(" ", "_"), approval_timestamp: new Date().toISOString(), approved_by: "operator" })
    .eq("recommendation_id", id);
  const rec = (await sb.from("ai_recommendations").select("*").eq("recommendation_id", id).single()).data;
  if (status.toLowerCase() === "approved" && rec) {
    if (rec.recommendation_type === "pause_campaign" && rec.campaign_id) {
      await sbUpdateCampaign(rec.campaign_id, { status: "paused" });
    }
    if (rec.recommendation_type === "rotate_number" && rec.phone_number_id) {
      await sb.from("phone_numbers").update({ status: "paused" }).eq("phone_number_id", rec.phone_number_id);
    }
  }
  return sbGetRecommendations();
}


export async function sbIsEmpty() {
  const { count } = await getSupabase().from("campaigns").select("*", { count: "exact", head: true });
  return (count ?? 0) === 0;
}
