// Multi-channel extension: Email + Google Ads creatives, compliance & risk.
// Lives alongside the existing SMS pipeline in mock-data.ts / compliance.ts.
// Pure functions + seeded mock data so the unified dashboard, library, leaderboard,
// generator, compliance and risk pages can render Email & GAds data without a backend.

import { BRANDS, type Brand } from "./mock-data";

export type Channel = "SMS" | "Email" | "Google Ads";
export const CHANNELS: Channel[] = ["SMS", "Email", "Google Ads"];

export type ChannelRiskLevel = "Low Risk" | "Medium Risk" | "High Risk" | "Critical";
export type RiskAction = "Scale" | "Test" | "Cooldown" | "Retire" | "Suspend";

export interface ComplianceIssue {
  law: string;
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  message: string;
}

export interface ChannelComplianceReport {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: ComplianceIssue[];
  riskLevel: ChannelRiskLevel;
}

function gradeOf(score: number): ChannelComplianceReport["grade"] {
  return score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
}
function levelOf(findings: ComplianceIssue[]): ChannelRiskLevel {
  if (findings.some((f) => f.severity === "critical")) return "Critical";
  if (findings.some((f) => f.severity === "high")) return "High Risk";
  if (findings.some((f) => f.severity === "medium")) return "Medium Risk";
  return "Low Risk";
}
const SEV_W = { critical: 40, high: 20, medium: 10, low: 4 } as const;
function reportFrom(findings: ComplianceIssue[]): ChannelComplianceReport {
  const penalty = findings.reduce((a, f) => a + SEV_W[f.severity], 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));
  return { score, grade: gradeOf(score), findings, riskLevel: levelOf(findings) };
}

// ============ EMAIL ============
export interface EmailCreative {
  id: string;
  channel: "Email";
  brand: Brand;
  campaign: string;
  campaignStage: 1 | 2 | 3 | 4;
  subjectLine: string;
  preheader: string;
  body: string;
  cta: string;
  hasUnsubscribeLink: boolean;
  hasPhysicalAddress: boolean;
  status: "Draft" | "Active" | "Paused" | "Retired";
  placeholders: string[];
}

const EMAIL_SUBJECT_SPAM = [
  /\b(free|win|winner|cash|prize|act now|urgent|guaranteed|risk[- ]?free)\b/i,
  /[!?]{2,}/,
  /\$\$+/,
];

export function evaluateEmailCompliance(c: {
  subjectLine: string;
  preheader: string;
  body: string;
  hasUnsubscribeLink: boolean;
  hasPhysicalAddress: boolean;
}): ChannelComplianceReport {
  const findings: ComplianceIssue[] = [];
  if (!c.hasUnsubscribeLink) {
    findings.push({ law: "CAN-SPAM", severity: "critical", title: "Missing unsubscribe link",
      message: "CAN-SPAM §5 requires a clear unsubscribe mechanism in every commercial email." });
  }
  if (!c.hasPhysicalAddress) {
    findings.push({ law: "CAN-SPAM", severity: "high", title: "Missing physical postal address",
      message: "Commercial email must include the sender's valid physical postal address." });
  }
  if (/\b(re:|fwd:)/i.test(c.subjectLine)) {
    findings.push({ law: "CAN-SPAM", severity: "high", title: "Deceptive subject prefix",
      message: "Re:/Fwd: in a marketing subject line is misleading per CAN-SPAM." });
  }
  if (EMAIL_SUBJECT_SPAM.some((r) => r.test(c.subjectLine))) {
    findings.push({ law: "CAN-SPAM", severity: "medium", title: "Spam trigger in subject",
      message: "Subject line contains common spam-filter triggers (free / win / urgent / !!! / $$)." });
  }
  if (c.subjectLine.length > 78) {
    findings.push({ law: "Best practice", severity: "low", title: "Subject too long",
      message: `Subject is ${c.subjectLine.length} chars; inbox preview truncates at ~60.` });
  }
  if (c.subjectLine === c.subjectLine.toUpperCase() && c.subjectLine.length > 6) {
    findings.push({ law: "CASL", severity: "medium", title: "ALL CAPS subject",
      message: "All-caps subjects trigger Canadian (CASL) spam heuristics." });
  }
  if (!/\b(unsubscribe|opt[\s-]?out|manage preferences)\b/i.test(c.body) && !c.hasUnsubscribeLink) {
    findings.push({ law: "CASL", severity: "high", title: "No opt-out language in body",
      message: "CASL requires functional opt-out for 60 days after send." });
  }
  if (/\bclick here\b/i.test(c.body)) {
    findings.push({ law: "Best practice", severity: "low", title: "Vague link text",
      message: "Replace 'click here' with descriptive anchor text for accessibility and deliverability." });
  }
  return reportFrom(findings);
}

const EMAIL_SAMPLES: Omit<EmailCreative, "id" | "brand" | "placeholders">[] = [
  { channel: "Email", campaign: "Spring Cash Offer", campaignStage: 1,
    subjectLine: "{{first_name}}, your home value is up in {{city}}",
    preheader: "See your updated cash offer in 60 seconds.",
    body: "Hi {{first_name}}, prices in {{city}} are climbing. Get an updated cash offer for your home — no obligation. Unsubscribe anytime.",
    cta: "View my offer", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Buyer Match Reminder", campaignStage: 2,
    subjectLine: "RE: a buyer for your {{city}} home",
    preheader: "Still interested in your property — quick look?",
    body: "We matched a buyer to your address. Click here to view the offer.",
    cta: "View buyer match", hasUnsubscribeLink: true, hasPhysicalAddress: false, status: "Active" },
  { channel: "Email", campaign: "Agent Compete", campaignStage: 1,
    subjectLine: "Let agents compete for your {{city}} listing",
    preheader: "Top local agents, one quick form.",
    body: "{{first_name}}, top {{city}} agents will compete for your listing so you sell faster and for more. Unsubscribe link below.",
    cta: "Start comparison", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Final Reminder", campaignStage: 4,
    subjectLine: "LAST CHANCE — your offer expires!!!",
    preheader: "Free cash offer — act now",
    body: "Final reminder — your guaranteed cash offer expires today. Click here.",
    cta: "Claim offer", hasUnsubscribeLink: false, hasPhysicalAddress: false, status: "Paused" },
  { channel: "Email", campaign: "Home Value Update", campaignStage: 2,
    subjectLine: "{{first_name}}, a quick update on {{city}} prices",
    preheader: "Two-minute read on neighborhood comps.",
    body: "Here's how {{city}} home values changed this month. Reply or unsubscribe below.",
    cta: "Read update", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Quick Offer", campaignStage: 1,
    subjectLine: "Quick offer ready for your home",
    preheader: "1-click cash offer — no obligation.",
    body: "Hi {{first_name}}, your cash offer is ready. Manage preferences anytime.",
    cta: "See my offer", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Selling Options", campaignStage: 1,
    subjectLine: "Three ways to sell your {{city}} home",
    preheader: "Cash, agent, or hybrid — explore in 2 minutes.",
    body: "{{first_name}}, explore selling options for {{city}}. Unsubscribe link below.",
    cta: "Compare options", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Property Match", campaignStage: 1,
    subjectLine: "Property match in your area",
    preheader: "We found a buyer for a home like yours.",
    body: "We found a buyer for a property near you. Click here to see the offer.",
    cta: "View match", hasUnsubscribeLink: true, hasPhysicalAddress: false, status: "Active" },
  { channel: "Email", campaign: "Re-engagement", campaignStage: 3,
    subjectLine: "Still thinking it over, {{first_name}}?",
    preheader: "Your offer is still pending.",
    body: "Hi {{first_name}}, your pending cash offer is waiting. Unsubscribe anytime.",
    cta: "Review offer", hasUnsubscribeLink: true, hasPhysicalAddress: true, status: "Active" },
  { channel: "Email", campaign: "Cooldown Test", campaignStage: 2,
    subjectLine: "FREE CASH OFFER GUARANTEED",
    preheader: "Win a cash offer today — risk free",
    body: "Guaranteed cash offer — 100% approved.",
    cta: "Claim now", hasUnsubscribeLink: false, hasPhysicalAddress: false, status: "Draft" },
];

export const EMAIL_CREATIVES: EmailCreative[] = EMAIL_SAMPLES.map((t, i) => ({
  ...t,
  id: `EML-${1000 + i}`,
  brand: BRANDS[i % BRANDS.length],
  placeholders: Array.from(new Set([...t.subjectLine.matchAll(/\{\{(\w+)\}\}/g)].map((m) => `{{${m[1]}}}`))),
}));

export interface EmailPerformance {
  creativeId: string;
  sent: number;
  delivered: number;
  opens: number;
  clicks: number;
  bounces: number;
  unsubs: number;
  revenue: number;
}

let _seed = 1337;
const _rand = () => { _seed = (_seed * 9301 + 49297) % 233280; return _seed / 233280; };
const _ri = (a: number, b: number) => Math.floor(_rand() * (b - a + 1)) + a;

export const EMAIL_METRICS: EmailPerformance[] = EMAIL_CREATIVES.map((c) => {
  const sent = _ri(5000, 80000);
  const delivered = Math.floor(sent * (0.92 + _rand() * 0.06));
  const opens = Math.floor(delivered * (0.18 + _rand() * 0.25));
  const clicks = Math.floor(opens * (0.05 + _rand() * 0.18));
  const bounces = sent - delivered + Math.floor(sent * _rand() * 0.01);
  const unsubs = Math.floor(delivered * (0.001 + _rand() * 0.012));
  const revenue = clicks * (4 + _rand() * 12);
  return { creativeId: c.id, sent, delivered, opens, clicks, bounces, unsubs, revenue };
});

// ============ GOOGLE ADS ============
export interface GoogleAdsCreative {
  id: string;
  channel: "Google Ads";
  brand: Brand;
  campaign: string;
  campaignStage: 1 | 2 | 3 | 4;
  headlines: string[];
  descriptions: string[];
  finalUrl: string;
  displayPath: string;
  status: "Draft" | "Active" | "Paused" | "Disapproved";
  placeholders: string[];
}

const GADS_RESTRICTED = /\b(guarantee|guaranteed|cure|miracle|risk[- ]?free|100%\s*safe|firearm|gun|ammo|weed|cbd|thc|gamble|casino)\b/i;
const GADS_SUPERLATIVE = /\b(best|cheapest|#1|number one|top rated)\b/i;
const GADS_TRIGGER = /\b(click here|free money|act now|urgent|last chance|exclusive deal)\b/i;

export function evaluateGoogleAdsCompliance(c: {
  headlines: string[];
  descriptions: string[];
  finalUrl: string;
}): ChannelComplianceReport {
  const findings: ComplianceIssue[] = [];
  const allText = [...c.headlines, ...c.descriptions].join(" ");
  c.headlines.forEach((h, i) => {
    if (h.length > 30) findings.push({
      law: "Google Ads Policy", severity: "high",
      title: `Headline ${i + 1} too long`,
      message: `Headlines must be ≤30 chars (got ${h.length}).`,
    });
  });
  c.descriptions.forEach((d, i) => {
    if (d.length > 90) findings.push({
      law: "Google Ads Policy", severity: "high",
      title: `Description ${i + 1} too long`,
      message: `Descriptions must be ≤90 chars (got ${d.length}).`,
    });
  });
  if (c.headlines.length < 3) findings.push({
    law: "Google Ads Policy", severity: "medium",
    title: "Too few headlines",
    message: "Responsive Search Ads recommend at least 3 (ideally 8-15) unique headlines.",
  });
  if (GADS_RESTRICTED.test(allText)) findings.push({
    law: "Restricted Content", severity: "critical",
    title: "Restricted vocabulary detected",
    message: "Ad references restricted content (guarantees, healthcare claims, firearms, gambling, etc.).",
  });
  if (GADS_SUPERLATIVE.test(allText)) findings.push({
    law: "Google Ads Policy", severity: "medium",
    title: "Unsupported superlative",
    message: "Claims like 'best' or '#1' require third-party verification per Google policy.",
  });
  if (GADS_TRIGGER.test(allText)) findings.push({
    law: "Google Ads Policy", severity: "medium",
    title: "Trigger word in copy",
    message: "Avoid 'click here', 'free money', 'act now', etc.; they reduce Ad Strength.",
  });
  if (!/^https:\/\//i.test(c.finalUrl)) findings.push({
    law: "Destination", severity: "critical",
    title: "Final URL not HTTPS",
    message: "Final URL must use HTTPS for ad safety review.",
  });
  if (/[!]{2,}|[?]{2,}/.test(allText)) findings.push({
    law: "Google Ads Policy", severity: "medium",
    title: "Excessive punctuation",
    message: "Repeated !! or ?? are not allowed in Google Ads copy.",
  });
  return reportFrom(findings);
}

const GADS_SAMPLES: Omit<GoogleAdsCreative, "id" | "brand" | "placeholders">[] = [
  { channel: "Google Ads", campaign: "Cash Offer Search", campaignStage: 1,
    headlines: ["Sell Your Home Fast", "Cash Offer in 24 Hours", "No Repairs, No Fees"],
    descriptions: ["Get a competitive cash offer for your home with no obligation.", "Trusted by thousands of homeowners across the US — see your offer today."],
    finalUrl: "https://example.com/cash-offer", displayPath: "cash-offer", status: "Active" },
  { channel: "Google Ads", campaign: "Home Value Lookup", campaignStage: 1,
    headlines: ["Find Your Home Value", "Free Home Valuation", "Updated Market Comps"],
    descriptions: ["See what your home is worth in today's market — instant report.", "Backed by recent local sales data, refreshed weekly."],
    finalUrl: "https://example.com/value", displayPath: "value", status: "Active" },
  { channel: "Google Ads", campaign: "Agent Match RSA", campaignStage: 1,
    headlines: ["Top Local Agents", "Compare Top Real Estate Agents", "Find Your Agent"],
    descriptions: ["Match with top-performing agents in your area, vetted by recent sales.", "Compare commissions, reviews, and recent results before you choose."],
    finalUrl: "https://example.com/agents", displayPath: "agents", status: "Active" },
  { channel: "Google Ads", campaign: "Risky Test", campaignStage: 2,
    headlines: ["GUARANTEED CASH OFFER!!", "We Are The #1 Buyer", "Best Price Guaranteed"],
    descriptions: ["Click here for the best deal — risk free and 100% safe guaranteed cash offer.", "Act now! Free money for your home — limited time only!!"],
    finalUrl: "http://example.com/risky", displayPath: "risky", status: "Disapproved" },
  { channel: "Google Ads", campaign: "Quick Sell Brand", campaignStage: 1,
    headlines: ["Sell Your House Today", "Fair Cash Offer", "Skip The Listing"],
    descriptions: ["Skip the listing process — get a fair, transparent cash offer in days.", "We buy homes in any condition. Free, no-obligation quote."],
    finalUrl: "https://example.com/quick", displayPath: "quick", status: "Active" },
  { channel: "Google Ads", campaign: "Selling Options", campaignStage: 2,
    headlines: ["Cash, Agent, or Hybrid", "Three Ways To Sell", "Compare Selling Paths"],
    descriptions: ["Compare cash offer, agent listing, or hybrid sale to find the best fit.", "Transparent fees, side-by-side timelines, and net proceeds."],
    finalUrl: "https://example.com/options", displayPath: "options", status: "Active" },
  { channel: "Google Ads", campaign: "Retargeting RSA", campaignStage: 3,
    headlines: ["Your Offer Is Waiting", "Pick Up Where You Left Off", "Resume Your Offer"],
    descriptions: ["Your saved cash offer is still available — finish in 60 seconds.", "Secure and private. No spam. View today."],
    finalUrl: "https://example.com/resume", displayPath: "resume", status: "Active" },
  { channel: "Google Ads", campaign: "Brand Defense", campaignStage: 1,
    headlines: ["Official Site", "Verified Home Buyer", "Trusted Cash Offers"],
    descriptions: ["The official site for verified, transparent cash offers.", "BBB accredited, A+ rated — get your offer in minutes."],
    finalUrl: "https://example.com/official", displayPath: "official", status: "Active" },
];

export const GADS_CREATIVES: GoogleAdsCreative[] = GADS_SAMPLES.map((t, i) => ({
  ...t,
  id: `GAD-${1000 + i}`,
  brand: BRANDS[i % BRANDS.length],
  placeholders: [],
}));

export interface GoogleAdsPerformance {
  creativeId: string;
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  qualityScore: number;
}

export const GADS_METRICS: GoogleAdsPerformance[] = GADS_CREATIVES.map((c) => {
  const impressions = _ri(20000, 250000);
  const ctr = 0.015 + _rand() * 0.06;
  const clicks = Math.floor(impressions * ctr);
  const cost = clicks * (1.2 + _rand() * 4);
  const conversions = Math.floor(clicks * (0.03 + _rand() * 0.12));
  const qualityScore = 4 + _ri(0, 6);
  return { creativeId: c.id, impressions, clicks, cost, conversions, qualityScore };
});

// ============ AGGREGATES ============
export interface EmailStats extends EmailPerformance {
  creative: EmailCreative;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  unsubRate: number;
  rpm: number;
  compliance: ChannelComplianceReport;
  riskAction: RiskAction;
}

export function getEmailStats(): EmailStats[] {
  return EMAIL_CREATIVES.map((c) => {
    const m = EMAIL_METRICS.find((x) => x.creativeId === c.id)!;
    const deliveryRate = m.sent ? m.delivered / m.sent : 0;
    const openRate = m.delivered ? m.opens / m.delivered : 0;
    const clickRate = m.opens ? m.clicks / m.opens : 0;
    const bounceRate = m.sent ? m.bounces / m.sent : 0;
    const unsubRate = m.delivered ? m.unsubs / m.delivered : 0;
    const rpm = m.delivered ? (m.revenue / m.delivered) * 1000 : 0;
    const compliance = evaluateEmailCompliance(c);
    let riskAction: RiskAction = "Test";
    if (compliance.riskLevel === "Critical") riskAction = "Suspend";
    else if (compliance.riskLevel === "High Risk") riskAction = "Cooldown";
    else if (rpm > 200 && unsubRate < 0.01 && openRate > 0.25) riskAction = "Scale";
    else if (unsubRate > 0.01 || bounceRate > 0.02) riskAction = "Retire";
    return { creative: c, ...m, deliveryRate, openRate, clickRate, bounceRate, unsubRate, rpm, compliance, riskAction };
  });
}

export interface GoogleAdsStats extends GoogleAdsPerformance {
  creative: GoogleAdsCreative;
  ctr: number;
  cpc: number;
  conversionRate: number;
  compliance: ChannelComplianceReport;
  riskAction: RiskAction;
}

export function getGoogleAdsStats(): GoogleAdsStats[] {
  return GADS_CREATIVES.map((c) => {
    const m = GADS_METRICS.find((x) => x.creativeId === c.id)!;
    const ctr = m.impressions ? m.clicks / m.impressions : 0;
    const cpc = m.clicks ? m.cost / m.clicks : 0;
    const conversionRate = m.clicks ? m.conversions / m.clicks : 0;
    const compliance = evaluateGoogleAdsCompliance(c);
    let riskAction: RiskAction = "Test";
    if (c.status === "Disapproved" || compliance.riskLevel === "Critical") riskAction = "Suspend";
    else if (compliance.riskLevel === "High Risk") riskAction = "Cooldown";
    else if (ctr > 0.04 && conversionRate > 0.08) riskAction = "Scale";
    else if (ctr < 0.015) riskAction = "Retire";
    return { creative: c, ...m, ctr, cpc, conversionRate, compliance, riskAction };
  });
}

export const RISKY_PHRASES_BY_CHANNEL: Record<Channel, string[]> = {
  SMS: ["guaranteed", "act now", "last chance", "free money", "100% approved"],
  Email: ["FREE", "WIN", "GUARANTEED", "RE: (in marketing)", "$$$", "!!!", "click here"],
  "Google Ads": ["guarantee", "#1", "best price", "click here", "risk free", "act now", "!!"],
};
