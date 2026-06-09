// Centralized mock data + helpers for SMS Creative Optimization System.
export const BRANDS = [
  "Trusted Property Offers / Ardexa",
  "Fidelity American Homes / RevX",
  "Simple Sale / HL",
  "Trusted Home Offers / CC",
  "United Home Buyer Network / Fluxa",
] as const;

export const OFFER_TYPES = ["Agent Match", "Cash Offer", "Buy Your Home", "Home Value"] as const;
export const PLATFORMS = ["Klaviyo", "MessageMedia", "Brevo"] as const;
export const ACCOUNTS = ["RevX", "Ardexa", "CC", "HL", "Fluxa"] as const;
export const STATUSES = ["Draft", "Testing", "Active", "Cooldown", "Retired", "Suspended"] as const;
export const ANGLES = [
  "Cash offer", "Home value", "Local buyer", "Buyer match", "Agent match",
  "Selling options", "Quick offer", "Reminder", "Final reminder",
  "Scarcity/urgency", "Link correction", "Owner confirmation", "Property match",
] as const;

export type Brand = (typeof BRANDS)[number];
export type OfferType = (typeof OFFER_TYPES)[number];
export type Platform = (typeof PLATFORMS)[number];
export type Account = (typeof ACCOUNTS)[number];
export type Status = (typeof STATUSES)[number];
export type Angle = (typeof ANGLES)[number];
export type SendStage = 1 | 2 | 3 | 4;

export type Recommendation =
  | "Scale" | "Keep Running" | "Test More" | "Watch"
  | "Strong but Risky" | "Cooldown" | "Retire"
  | "Suspend Immediately" | "Insufficient Data";

export type RiskLevel = "Low Risk" | "Medium Risk" | "High Risk" | "Critical" | "Data Missing";

export interface Creative {
  id: string;
  externalCreativeId?: string;
  text: string;
  brand: Brand;
  offerType: OfferType;
  angle: Angle;
  status: Status;
  sendStage: SendStage;
  placeholders: string[];
  characterCount: number;
  estimatedExpandedLength: number;
  smsBillingRisk: "1X Safe" | "Borderline" | "2X Risk" | "Confirmed 2X Issue";
  createdAt: string;
  updatedAt: string;
  approvalStatus: "Approved" | "Pending" | "Rejected";
  notes?: string;
}

export interface CampaignDrop {
  id: string;
  dropId: string;
  date: string;
  platform: Platform;
  account: Account;
  audience: string;
  sender: string;
  creativeId: string;
  offerType: OfferType;
  sendStage: SendStage;
  landingPage: string;
  delivered: number;
  sends: number;
  scheduledStatus: "Scheduled" | "Sent" | "Cancelled";
}

export interface PerformanceMetric {
  dropId: string;
  creativeId: string;
  revenue: number;
  leads: number;
  clientLeads: number;
  gaClicks: number;
  clicks: number;
  cost: number;
  hardBounce: number;
  softBounce: number;
  websiteUnsubs: number;
  platformUnsubs: number | null; // null = not available
}

const SAMPLE_TEMPLATES: { text: string; angle: Angle; stage: SendStage }[] = [
  { text: "Hi #fname#, we have a buyer for your home. Are you the owner? Click for offer: #customField1# Reply NO if not owner. Text STOP to opt out.", angle: "Owner confirmation", stage: 1 },
  { text: "#fname# cash offers are trending in your area. See yours in 1 click: #customField1# Reply STOP to opt out.", angle: "Cash offer", stage: 1 },
  { text: "Notice for #location# residents: #firstname#, just 2 days left to view offer for your home. #customField1# Reply STOP to opt out.", angle: "Scarcity/urgency", stage: 3 },
  { text: "Hi #firstname#, Amanda here. Prices are up in your city. Interested in an updated offer for #location#? #customField1#", angle: "Home value", stage: 2 },
  { text: "People are still interested in #location#. See your pending cash offer here #customField1# Reply STOP to opt out.", angle: "Reminder", stage: 2 },
  { text: "#firstname#, let cash buyers & agents compete for your home to maximize price & sell quickly. Start here #customField1# Reply STOP to opt out.", angle: "Agent match", stage: 1 },
  { text: "Sorry the last link didn't work. Buyers are still looking for homes and want to make you an offer. Click here: #customField1# Reply STOP to opt out.", angle: "Link correction", stage: 2 },
  { text: "#fname#, local buyer looking for property like yours in #location#. View offer: #customField1# STOP to end.", angle: "Local buyer", stage: 1 },
  { text: "#firstname#, one last time — final reminder to view your cash offer in #location#: #customField1# Reply STOP to opt out.", angle: "Final reminder", stage: 4 },
  { text: "#fname#, buyer match found for #address_line1#. See offer: #customField1# Reply STOP to opt out.", angle: "Buyer match", stage: 1 },
  { text: "#firstname#, quick offer ready for your #location# home. Tap: #customField1# Text STOP to end.", angle: "Quick offer", stage: 2 },
  { text: "#fname#, explore your selling options in #location# — agent, cash, or hybrid. #customField1# STOP to opt out.", angle: "Selling options", stage: 1 },
];

function extractPlaceholders(text: string): string[] {
  return Array.from(new Set(text.match(/#[a-zA-Z0-9_]+#/g) ?? []));
}

function estimateExpanded(text: string): number {
  // crude expansion: firstname=8, fname=6, location=12, address_line1=24, customField1=23 (short link), link=23
  const budgets: Record<string, number> = {
    "#fname#": 6, "#firstname#": 8, "#city#": 10, "#location#": 12,
    "#address_line1#": 24, "#customField1#": 23, "#link#": 23,
    "#actual_link_with_pre-pop#": 23,
  };
  let len = text.length;
  for (const [k, v] of Object.entries(budgets)) {
    while (text.includes(k)) {
      len = len - k.length + v;
      text = text.replace(k, " ".repeat(v));
    }
  }
  return len;
}

function billingRisk(expanded: number): Creative["smsBillingRisk"] {
  if (expanded <= 155) return "1X Safe";
  if (expanded <= 160) return "Borderline";
  if (expanded <= 175) return "2X Risk";
  return "Confirmed 2X Issue";
}

// Seeded random
let seed = 42;
function rand() {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randint(a: number, b: number) {
  return Math.floor(rand() * (b - a + 1)) + a;
}

export const CREATIVES: Creative[] = Array.from({ length: 60 }, (_, i) => {
  const t = SAMPLE_TEMPLATES[i % SAMPLE_TEMPLATES.length];
  const expanded = estimateExpanded(t.text);
  const id = `CRV-${String(1000 + i)}`;
  const createdAt = new Date(2026, 0, randint(1, 28)).toISOString();
  return {
    id,
    externalCreativeId: `EXT-${randint(10000, 99999)}`,
    text: t.text,
    brand: pick(BRANDS),
    offerType: pick(OFFER_TYPES),
    angle: t.angle,
    status: i < 4 ? "Draft" : i < 8 ? "Testing" : i < 48 ? "Active" : i < 54 ? "Cooldown" : i < 58 ? "Retired" : "Suspended",
    sendStage: t.stage,
    placeholders: extractPlaceholders(t.text),
    characterCount: t.text.length,
    estimatedExpandedLength: expanded,
    smsBillingRisk: billingRisk(expanded),
    createdAt,
    updatedAt: createdAt,
    approvalStatus: i < 4 ? "Pending" : "Approved",
    notes: undefined,
  };
});

export const DROPS: CampaignDrop[] = [];
export const METRICS: PerformanceMetric[] = [];

for (let d = 0; d < 240; d++) {
  const creative = CREATIVES[randint(0, CREATIVES.length - 1)];
  const dropId = `CCTX${String(1000 + d).padStart(8, "0")}`;
  const date = new Date(2026, randint(0, 4), randint(1, 28)).toISOString().slice(0, 10);
  const sends = randint(800, 50000);
  const delivered = Math.floor(sends * (0.88 + rand() * 0.1));
  const drop: CampaignDrop = {
    id: `D-${d}`,
    dropId,
    date,
    platform: pick(PLATFORMS),
    account: pick(ACCOUNTS),
    audience: `Aud-${randint(1, 12)}`,
    sender: `Sender-${randint(1, 6)}`,
    creativeId: creative.id,
    offerType: creative.offerType,
    sendStage: creative.sendStage,
    landingPage: `lp-${randint(1, 8)}`,
    delivered,
    sends,
    scheduledStatus: "Sent",
  };
  const revenue = Math.max(0, delivered * (0.5 + rand() * 4));
  const leads = Math.floor(delivered * (0.002 + rand() * 0.02));
  METRICS.push({
    dropId,
    creativeId: creative.id,
    revenue,
    leads,
    clientLeads: Math.floor(leads * 0.6),
    gaClicks: Math.floor(delivered * (0.01 + rand() * 0.05)),
    clicks: Math.floor(delivered * (0.02 + rand() * 0.06)),
    cost: delivered * (0.008 + rand() * 0.006),
    hardBounce: Math.floor(sends * rand() * 0.02),
    softBounce: Math.floor(sends * rand() * 0.04),
    websiteUnsubs: Math.floor(delivered * rand() * 0.015),
    platformUnsubs: rand() > 0.35 ? Math.floor(delivered * rand() * 0.02) : null,
  });
  DROPS.push(drop);
}

// ----- Aggregations -----
import { evaluateCompliance, type ComplianceReport, type Severity } from "./compliance";

export type ComplianceRisk = "Low Risk" | "Medium Risk" | "High Risk" | "Critical";

export interface CreativeStats {
  creative: Creative;
  delivered: number;
  sends: number;
  revenue: number;
  leads: number;
  clientLeads: number;
  gaClicks: number;
  cost: number;
  websiteUnsubs: number;
  platformUnsubs: number | null;
  platformCoverage: "Complete" | "Partial" | "Missing";
  rpm: number | null;
  leadRate: number | null;
  gaCtr: number | null;
  websiteUnsubRate: number | null;
  platformUnsubRate: number | null;
  totalKnownUnsubRate: number | null;
  deliveryRate: number | null;
  cpl: number | null;
  roas: number | null;
  risk: RiskLevel;
  recommendation: Recommendation;
  reason: string;
  // Compliance
  compliance: ComplianceReport;
  complianceRisk: ComplianceRisk;
  complianceReason: string;
  // Composite ranking
  compositeScore: number | null;
  topActions: string[];
}

const MIN_DELIVERED = 1000;

function severityToRisk(findings: { severity: Severity }[]): ComplianceRisk {
  if (findings.some((f) => f.severity === "critical")) return "Critical";
  if (findings.some((f) => f.severity === "high")) return "High Risk";
  if (findings.some((f) => f.severity === "medium")) return "Medium Risk";
  return "Low Risk";
}

function clamp01(n: number) { return Math.max(0, Math.min(1, n)); }

export function getCreativeStats(): CreativeStats[] {
  const base = CREATIVES.map((c) => {
    const m = METRICS.filter((x) => x.creativeId === c.id);
    const drops = DROPS.filter((d) => d.creativeId === c.id);
    const delivered = drops.reduce((a, b) => a + b.delivered, 0);
    const sends = drops.reduce((a, b) => a + b.sends, 0);
    const revenue = m.reduce((a, b) => a + b.revenue, 0);
    const leads = m.reduce((a, b) => a + b.leads, 0);
    const clientLeads = m.reduce((a, b) => a + b.clientLeads, 0);
    const gaClicks = m.reduce((a, b) => a + b.gaClicks, 0);
    const cost = m.reduce((a, b) => a + b.cost, 0);
    const websiteUnsubs = m.reduce((a, b) => a + b.websiteUnsubs, 0);
    const platformCount = m.filter((x) => x.platformUnsubs !== null).length;
    const platformCoverage: CreativeStats["platformCoverage"] =
      platformCount === 0 ? "Missing" : platformCount === m.length ? "Complete" : "Partial";
    const platformUnsubs = platformCount === 0 ? null : m.reduce((a, b) => a + (b.platformUnsubs ?? 0), 0);
    const rpm = delivered > 0 ? (revenue / delivered) * 1000 : null;
    const leadRate = delivered > 0 ? leads / delivered : null;
    const gaCtr = delivered > 0 ? gaClicks / delivered : null;
    const websiteUnsubRate = delivered > 0 ? websiteUnsubs / delivered : null;
    const platformUnsubRate = platformUnsubs !== null && delivered > 0 ? platformUnsubs / delivered : null;
    const totalKnownUnsubs = websiteUnsubs + (platformUnsubs ?? 0);
    const totalKnownUnsubRate = delivered > 0 ? totalKnownUnsubs / delivered : null;
    const deliveryRate = sends > 0 ? delivered / sends : null;
    const cpl = leads > 0 ? cost / leads : null;
    const roas = cost > 0 ? revenue / cost : null;

    // Unsub-driven operational risk (existing semantics)
    let risk: RiskLevel = "Low Risk";
    if (platformCoverage === "Missing") risk = "Data Missing";
    const unsubRisk = totalKnownUnsubRate ?? 0;
    if (unsubRisk > 0.03) risk = "Critical";
    else if (unsubRisk > 0.02) risk = "High Risk";
    else if (unsubRisk > 0.012) risk = "Medium Risk";

    // Compliance evaluation (TCPA / CTIA / FTC / 10DLC / state)
    const compliance = evaluateCompliance(c.text, c);
    const complianceRisk = severityToRisk(compliance.findings);
    const complianceReason = compliance.findings.length === 0
      ? "No compliance violations detected."
      : compliance.findings.slice(0, 3).map((f) => `${f.title}: ${f.message}`).join(" · ");

    return {
      creative: c, delivered, sends, revenue, leads, clientLeads, gaClicks, cost,
      websiteUnsubs, platformUnsubs, platformCoverage,
      rpm, leadRate, gaCtr, websiteUnsubRate, platformUnsubRate, totalKnownUnsubRate,
      deliveryRate, cpl, roas, risk,
      compliance, complianceRisk, complianceReason,
    };
  });

  // Normalize against dataset max for composite score
  const maxRpm = Math.max(1, ...base.map((b) => b.rpm ?? 0));
  const maxLead = Math.max(0.0001, ...base.map((b) => b.leadRate ?? 0));
  const maxCtr = Math.max(0.0001, ...base.map((b) => b.gaCtr ?? 0));

  const complianceWeight: Record<ComplianceRisk, number> = {
    "Low Risk": 0, "Medium Risk": 0.35, "High Risk": 0.7, "Critical": 1,
  };

  return base.map((b) => {
    let recommendation: Recommendation = "Keep Running";
    let reason = "Performance within expected range.";
    let compositeScore: number | null = null;

    if (b.delivered < MIN_DELIVERED) {
      recommendation = "Insufficient Data";
      reason = `Delivered (${b.delivered.toLocaleString()}) below ${MIN_DELIVERED.toLocaleString()} threshold.`;
    } else {
      // Composite: 50 RPM + 12 LeadRate + 8 GA CTR + 10 Delivery + 20 TCPA − 20 unsub − 10 billing − compliance penalty (up to 20)
      const rpmScore = clamp01((b.rpm ?? 0) / maxRpm) * 50;
      const leadScore = clamp01((b.leadRate ?? 0) / maxLead) * 12;
      const ctrScore = clamp01((b.gaCtr ?? 0) / maxCtr) * 8;
      const deliveryScore = clamp01(b.deliveryRate ?? 0) * 10;
      const tcpaScore = clamp01(b.compliance.score / 100) * 20;
      const unsubPenalty = clamp01((b.totalKnownUnsubRate ?? 0) / 0.05) * 20;
      const billingPenalty = b.creative.smsBillingRisk === "Confirmed 2X Issue" ? 10
        : b.creative.smsBillingRisk === "2X Risk" ? 7
        : b.creative.smsBillingRisk === "Borderline" ? 3 : 0;
      const compliancePenalty = complianceWeight[b.complianceRisk] * 20;
      compositeScore = Math.max(0, Math.min(100,
        rpmScore + leadScore + ctrScore + deliveryScore + tcpaScore - unsubPenalty - billingPenalty - compliancePenalty,
      ));

      const unsubRisk = b.totalKnownUnsubRate ?? 0;
      if (b.complianceRisk === "Critical") {
        recommendation = "Suspend Immediately";
        reason = "Critical compliance violation — pause until copy is fixed.";
      } else if ((b.rpm ?? 0) > 800 && unsubRisk < 0.012 && b.complianceRisk === "Low Risk") {
        recommendation = "Scale";
        reason = "High RPM, compliant copy, and acceptable unsub rate.";
      } else if ((b.rpm ?? 0) > 800 && (unsubRisk >= 0.018 || b.complianceRisk === "High Risk")) {
        recommendation = "Strong but Risky";
        reason = "High RPM but elevated unsub or compliance risk — monitor closely.";
      } else if ((b.rpm ?? 0) > 600 && b.delivered < 5000) {
        recommendation = "Test More";
        reason = "Promising RPM but sample size still small.";
      } else if ((b.rpm ?? 0) < 200 && unsubRisk > 0.02) {
        recommendation = "Retire";
        reason = "Low RPM combined with high unsubscribe risk.";
      } else if (unsubRisk > 0.025) {
        recommendation = "Cooldown";
        reason = "Elevated unsub rate — cool down before reuse.";
      } else if ((b.rpm ?? 0) < 250) {
        recommendation = "Watch";
        reason = "Weak RPM trend — monitor before retiring.";
      }
    }
    if (b.creative.status === "Suspended") {
      recommendation = "Suspend Immediately";
      reason = "Creative is currently suspended.";
    }

    // Top 3 actionable insights
    const topActions: string[] = [];
    if (recommendation === "Scale") topActions.push("Scale as-is across all sending platforms.");
    if (b.complianceRisk !== "Low Risk") topActions.push(`Modify wording for compliance (${b.compliance.findings[0]?.title ?? "review"}).`);
    if ((b.rpm ?? 0) > 600 && b.delivered < 5000) topActions.push("Move to expanded test pool to confirm RPM at scale.");
    if (b.creative.smsBillingRisk !== "1X Safe") topActions.push("Trim copy below 155 chars to avoid 2X SMS billing.");
    if ((b.totalKnownUnsubRate ?? 0) > 0.02) topActions.push("Investigate unsub spike before further sends.");
    if (recommendation === "Watch" || recommendation === "Keep Running") topActions.push("Keep running while monitoring weekly RPM trend.");
    if (recommendation === "Insufficient Data") topActions.push(`Acquire ≥${MIN_DELIVERED.toLocaleString()} delivered before action.`);
    while (topActions.length < 3) topActions.push("Maintain current cadence.");

    return { ...b, recommendation, reason, compositeScore, topActions: topActions.slice(0, 3) };
  });
}

export function getDailyTrend() {
  const byDate = new Map<string, { delivered: number; revenue: number; leads: number; gaClicks: number; websiteUnsubs: number; sends: number }>();
  for (const d of DROPS) {
    const m = METRICS.find((x) => x.dropId === d.dropId)!;
    const cur = byDate.get(d.date) ?? { delivered: 0, revenue: 0, leads: 0, gaClicks: 0, websiteUnsubs: 0, sends: 0 };
    cur.delivered += d.delivered;
    cur.sends += d.sends;
    cur.revenue += m.revenue;
    cur.leads += m.leads;
    cur.gaClicks += m.gaClicks;
    cur.websiteUnsubs += m.websiteUnsubs;
    byDate.set(d.date, cur);
  }
  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date,
      rpm: v.delivered ? (v.revenue / v.delivered) * 1000 : 0,
      leadRate: v.delivered ? (v.leads / v.delivered) * 100 : 0,
      gaCtr: v.delivered ? (v.gaClicks / v.delivered) * 100 : 0,
      websiteUnsubRate: v.delivered ? (v.websiteUnsubs / v.delivered) * 100 : 0,
      deliveryRate: v.sends ? (v.delivered / v.sends) * 100 : 0,
      revenue: v.revenue,
    }));
}

export function fmtMoney(n: number | null | undefined) {
  if (n == null || !isFinite(n)) return "—";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}
export function fmtNum(n: number | null | undefined, digits = 0) {
  if (n == null || !isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}
export function fmtPct(n: number | null | undefined, digits = 2) {
  if (n == null || !isFinite(n)) return "—";
  return `${(n * 100).toFixed(digits)}%`;
}
export function fmtRpm(n: number | null | undefined) {
  if (n == null || !isFinite(n)) return "Unavailable";
  return `$${n.toFixed(2)}`;
}

export { estimateExpanded, billingRisk, extractPlaceholders };
