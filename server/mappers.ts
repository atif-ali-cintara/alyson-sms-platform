import type { Database } from "better-sqlite3";

export function mapCampaignRow(row: Record<string, unknown>, sends: Record<string, unknown>[]) {
  const stopRate =
  sends.length > 0
    ? sends.reduce((s, x) => s + Number(x.unsubscribes ?? 0), 0) /
      Math.max(1, sends.reduce((s, x) => s + Number(x.delivered ?? 0), 0)) *
      100
    : 0;
  const messagesSent = sends.reduce((s, x) => s + Number(x.sends ?? 0), 0);
  const delivered = sends.reduce((s, x) => s + Number(x.delivered ?? 0), 0);
  const netProfit = sends.reduce((s, x) => s + Number(x.net_profit ?? 0), 0);
  const clicks = sends.reduce((s, x) => s + Number(x.klaviyo_clicks ?? 0), 0);
  const leads = sends.reduce((s, x) => s + Number(x.leads ?? 0), 0);
  const statusMap: Record<string, string> = {
    active: "Healthy",
    warning: "Warning",
    at_risk: "Critical",
    paused: "Warning",
  };
  const riskMap: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };
  const dbStatus = String(row.status ?? "active");
  const uiStatus =
    dbStatus === "at_risk" ? "Critical" : dbStatus === "warning" ? "Warning" : "Healthy";
  const risk =
    stopRate > 3 ? "High" : stopRate > 1.8 ? "Medium" : riskMap[String(row.risk_level ?? "low")] ?? "Low";

  return {
    id: String(row.campaign_id),
    name: String(row.campaign_name),
    client: String(row.client_name ?? ""),
    vertical: String(row.vertical),
    platform: String(row.platform_name ?? ""),
    phoneNumber: row.phone_label ? String(row.phone_label) : `PN-${String(row.phone_number_id ?? "").padStart(3, "0")}`,
    status: statusMap[dbStatus] ?? uiStatus,
    profitable: netProfit > 0,
    compliant: Number(row.compliance_score ?? 0) >= 60,
    messagesSent,
    delivered,
    deliveryRate: messagesSent > 0 ? +((delivered / messagesSent) * 100).toFixed(1) : 0,
    ctr: delivered > 0 ? +((clicks / delivered) * 100).toFixed(2) : 0,
    conversionRate: delivered > 0 ? +((leads / delivered) * 100).toFixed(2) : 0,
    stopRate: +stopRate.toFixed(2),
    netProfit,
    performanceScore: Math.round(Number(row.performance_score ?? 0)),
    complianceScore: Math.round(Number(row.compliance_score ?? 0)),
    recommendedAction:
      uiStatus === "Critical"
        ? "Pause & rotate phone"
        : uiStatus === "Warning"
          ? "Test new creative"
          : "Continue",
    riskLevel: risk,
    sends: sends.map((s) => ({
      sendNumber: Number(s.send_number),
      date: String(s.sent_at ?? "").slice(0, 10),
      uploaded: Number(s.sends ?? 0),
      attempted: Number(s.sends ?? 0),
      delivered: Number(s.delivered ?? 0),
      clicks: Number(s.klaviyo_clicks ?? 0),
      replies: Math.floor(Number(s.klaviyo_clicks ?? 0) * 0.25),
      positiveReplies: Math.floor(Number(s.leads ?? 0) * 0.4),
      qualifiedLeads: Number(s.leads ?? 0),
      revenue: Number(s.revenue ?? 0),
      netProfit: Number(s.net_profit ?? 0),
      stops: Number(s.unsubscribes ?? 0),
    })),
  };
}

export function getCampaigns(db: Database, filters?: { status?: string; vertical?: string }) {
  let sql = `
    SELECT c.*, cl.client_name, p.platform_name,
      printf('PN-%03d', pn.phone_number_id) as phone_label, pn.phone_number_id
    FROM campaigns c
    JOIN clients cl ON c.client_id = cl.client_id
    JOIN platforms p ON c.platform_id = p.platform_id
    LEFT JOIN phone_numbers pn ON c.phone_number_id = pn.phone_number_id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (filters?.vertical && filters.vertical !== "All") {
    sql += " AND c.vertical = ?";
    params.push(filters.vertical);
  }
  sql += " ORDER BY c.campaign_name";
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  const sendStmt = db.prepare(
    "SELECT * FROM campaign_sends WHERE campaign_id = ? ORDER BY send_number",
  );
  return rows
    .map((row) => {
      const sends = sendStmt.all(row.campaign_id) as Record<string, unknown>[];
      const c = mapCampaignRow(row, sends);
      if (filters?.status && filters.status !== "All" && c.status !== filters.status) return null;
      return c;
    })
    .filter(Boolean);
}

export function getCampaignById(db: Database, id: string) {
  const row = db
    .prepare(
      `SELECT c.*, cl.client_name, p.platform_name,
        printf('PN-%03d', pn.phone_number_id) as phone_label, pn.phone_number_id
       FROM campaigns c
       JOIN clients cl ON c.client_id = cl.client_id
       JOIN platforms p ON c.platform_id = p.platform_id
       LEFT JOIN phone_numbers pn ON c.phone_number_id = pn.phone_number_id
       WHERE c.campaign_id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const sends = db
    .prepare("SELECT * FROM campaign_sends WHERE campaign_id = ? ORDER BY send_number")
    .all(id) as Record<string, unknown>[];
  return mapCampaignRow(row, sends);
}

export function getPhoneNumbers(db: Database) {
  const rows = db.prepare("SELECT * FROM phone_numbers ORDER BY reputation_score DESC").all() as Record<
    string,
    unknown
  >[];
  const typeMap: Record<string, string> = {
    "10DLC": "10DLC",
    toll_free: "Toll-Free",
    short_code: "Short Code",
  };
  const statusMap: Record<string, string> = {
    active: "Active",
    warming: "Warming",
    paused: "Paused",
    at_risk: "At Risk",
  };
  return rows.map((r) => ({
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
  if (d.length >= 11)
    return `+1 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 11)}`;
  return p;
}

export function getPlatforms(db: Database) {
  const rows = db.prepare("SELECT * FROM platforms ORDER BY platform_name").all() as Record<string, unknown>[];
  const riskMap: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };
  return rows.map((r) => ({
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

export function getCreatives(db: Database) {
  const rows = db.prepare("SELECT * FROM creatives ORDER BY creative_id").all() as Record<string, unknown>[];
  return rows.map((r) => {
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

const recTypeMap: Record<string, string> = {
  pause_campaign: "Pause Campaign",
  continue_campaign: "Continue Campaign",
  rotate_number: "Rotate Phone Number",
  pause_number: "Pause Phone Number",
  change_platform: "Change Platform",
  change_creative: "Change Creative",
  review_compliance: "Review Compliance",
  watch_filtering: "Watch Carrier Filtering",
  reduce_volume: "Reduce Send Volume",
  run_ab_test: "Run A/B Creative Test",
};

const statusMap: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  mark_for_review: "Review",
};

export function getRecommendations(db: Database) {
  const rows = db
    .prepare("SELECT * FROM ai_recommendations ORDER BY confidence_score DESC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => {
    let metrics: { label: string; value: string; tone?: string }[] = [];
    try {
      metrics = JSON.parse(String(r.supporting_metrics ?? "[]"));
    } catch {
      metrics = [];
    }
    const riskMap: Record<string, string> = { low: "Low", medium: "Medium", high: "High" };
    return {
      id: `r_${r.recommendation_id}`,
      title: String(r.recommendation_title),
      type: (recTypeMap[String(r.recommendation_type)] ?? "Review Compliance") as never,
      confidence: Math.round(Number(r.confidence_score ?? 0)),
      expectedImpact: String(r.expected_impact ?? ""),
      risk: (riskMap[String(r.risk_level ?? "low")] ?? "Low") as "Low" | "Medium" | "High",
      explanation: String(r.explanation ?? ""),
      metrics,
      status: (statusMap[String(r.status)] ?? "Pending") as "Pending" | "Approved" | "Rejected" | "Review",
      target: String(r.campaign_id ?? r.phone_number_id ?? ""),
    };
  });
}

export function getOverview(db: Database, range?: { from?: string; to?: string }) {
  const campaigns = getCampaigns(db) as ReturnType<typeof mapCampaignRow>[];
  const totalSent = campaigns.reduce((s, c) => s + c.messagesSent, 0);
  const totalDelivered = campaigns.reduce((s, c) => s + c.delivered, 0);
  const totalProfit = campaigns.reduce((s, c) => s + c.netProfit, 0);
  const avgDelivery = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0;
  const avgCtr = campaigns.length ? campaigns.reduce((s, c) => s + c.ctr, 0) / campaigns.length : 0;
  const avgConv = campaigns.length ? campaigns.reduce((s, c) => s + c.conversionRate, 0) / campaigns.length : 0;
  const avgStop = campaigns.length ? campaigns.reduce((s, c) => s + c.stopRate, 0) / campaigns.length : 0;
  const healthy = campaigns.filter((c) => c.status === "Healthy").length;
  const healthScore = Math.round((healthy / Math.max(1, campaigns.length)) * 100);

  const trend = Array.from({ length: 30 }, (_, i) => {
    const r = ((i * 17 + 99) % 100) / 100;
    return {
      day: i + 1,
      date: new Date(Date.now() - (29 - i) * 86400000).toISOString().slice(5, 10),
      delivery: +(91 + Math.sin(i / 4) * 2 + r * 1.4).toFixed(2),
      ctr: +(5.4 + Math.cos(i / 5) * 0.6 + r * 0.5).toFixed(2),
      conversion: +(1.8 + Math.sin(i / 6) * 0.3 + r * 0.2).toFixed(2),
      stop: +(1.0 + (i > 22 ? (i - 22) * 0.18 : 0) + r * 0.3).toFixed(2),
      profit: Math.round(8000 + Math.sin(i / 5) * 2400 + (r - 0.5) * 3000),
    };
  });

  const atRisk = campaigns.filter((c) => c.status !== "Healthy").length;
  const aiSummary = `Delivery is stable at ${avgDelivery.toFixed(1)}%, with ${atRisk} campaigns needing attention. Net profit totals $${(totalProfit / 1000).toFixed(1)}k across ${campaigns.length} campaigns. Review pending AI recommendations to protect sender reputation.`;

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
    aiSummary,
    campaigns,
    phoneNumbers: getPhoneNumbers(db),
    platformList: getPlatforms(db),
  };
}

export function getCompliance(db: Database, campaignId = "c_1") {
  const check = db
    .prepare("SELECT * FROM compliance_check_results WHERE campaign_id = ? ORDER BY checked_at DESC LIMIT 1")
    .get(campaignId) as Record<string, unknown> | undefined;

  const criteria = [
    { label: "Company readiness", score: 92, status: "Approved", source: "Alyson Compliance API" },
    { label: "Landing page QA", score: 88, status: "Approved", source: "Alyson Compliance API" },
    { label: "Consent QA", score: 76, status: "Needs Review", source: "Alyson Compliance API" },
    { label: "Vendor / KYC readiness", score: 95, status: "Approved", source: "Alyson Compliance API" },
    { label: "Message copy risk", score: 64, status: "Warning", source: "Internal" },
    { label: "Carrier filtering risk", score: 71, status: "Warning", source: "Internal" },
    { label: "TCPA / consent risk", score: 84, status: "Safe", source: "Internal" },
  ];

  const riskBreakdown = check
    ? [
        { label: "STOP rate risk", value: capitalize(String(check.stop_rate_risk)), tone: toneFor(String(check.stop_rate_risk)) },
        { label: "Spam complaint risk", value: capitalize(String(check.spam_complaint_risk)), tone: toneFor(String(check.spam_complaint_risk)) },
        { label: "Carrier filtering risk", value: capitalize(String(check.carrier_filtering_risk)), tone: toneFor(String(check.carrier_filtering_risk)) },
        { label: "TCPA / consent risk", value: capitalize(String(check.tcpa_consent_risk)), tone: toneFor(String(check.tcpa_consent_risk)) },
        { label: "Message copy risk", value: capitalize(String(check.copy_risk)), tone: toneFor(String(check.copy_risk)) },
      ]
    : [];

  let requiredFixes: string[] = [];
  try {
    requiredFixes = JSON.parse(String(check?.required_fixes ?? "[]"));
  } catch {
    requiredFixes = [];
  }

  const canSendRaw = String(check?.can_send ?? "yes");
  const canSend =
    canSendRaw === "no" ? "No" : canSendRaw === "needs_review" ? "Needs Review" : "Yes";

  return { criteria, riskBreakdown, requiredFixes, canSend, campaignId, checkId: check?.check_id };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function toneFor(risk: string) {
  if (risk === "high") return "destructive";
  if (risk === "medium") return "warning";
  return "success";
}

export function getSettings(db: Database) {
  const rows = db.prepare("SELECT key, value FROM app_settings").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function getReports(db: Database) {
  return db
    .prepare("SELECT report_id as id, title, description, report_type as type, generated_at as generatedAt FROM reports ORDER BY generated_at DESC")
    .all();
}
