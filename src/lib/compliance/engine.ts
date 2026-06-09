// TCPA + CTIA + state-law compliance evaluation for SMS creatives sent to
// US homeowners. Pure functions — no network. Used by the Compliance page and
// can be wired into the AI Creative Generator for ranking.

import type { Creative } from "@/products/creative/lib/mock-data";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface ComplianceRule {
  id: string;
  law: "TCPA" | "CTIA" | "CAN-SPAM" | "State" | "FTC" | "10DLC";
  title: string;
  description: string;
  severity: Severity;
  /** Returns issue text if the rule is violated, or null when compliant. */
  check: (text: string, ctx?: Partial<Creative>) => string | null;
}

// ---------- Helpers ----------
const hasStop = (t: string) =>
  /\b(reply|text)\s+stop\b/i.test(t) || /\bstop\s*(=|to|2)?\s*(opt\s*out|end|cancel|unsubscribe)\b/i.test(t) || /\bstop\b/i.test(t);
const hasHelp = (t: string) => /\bhelp\b/i.test(t);
const hasBrandIdent = (t: string, brand?: string) => {
  if (!brand) return /\b(from|by)\s+[A-Z][a-zA-Z]+/.test(t);
  const tokens = brand.split(/[^A-Za-z]+/).filter((w) => w.length > 3);
  return tokens.some((tok) => new RegExp(`\\b${tok}\\b`, "i").test(t));
};
const SHAFT_C = /\b(sex|porn|nude|hate|kill|gun|firearm|ammo|beer|wine|liquor|vodka|whiskey|cigarette|tobacco|vape|nicotine|weed|cannabis|marijuana|cbd|thc)\b/i;
const DECEPTIVE = /\b(guaranteed|guarantee|100%\s*approved|risk[- ]?free|no\s+obligation\s+cash|instant\s+approval|you\s+have\s+won|congratulations.*selected)\b/i;
const URL_SHORTENER = /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly)\b/i;
const ALL_CAPS_RUN = /\b[A-Z]{5,}\b/;
const EXCESS_PUNCT = /[!?]{2,}/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

// ---------- Carrier / platform risky-word library ----------
export type RiskyCategory =
  | "Financial Incentives"
  | "Urgency / Scarcity"
  | "Overly Promotional"
  | "Over-specific Claims"
  | "Link-heavy / Shortened URLs"
  | "Excessive Personalization"
  | "Industry-sensitive"
  | "Misleading / Over-promising";

interface RiskyEntry { category: RiskyCategory; weight: Severity; phrases: string[]; }

export const RISKY_WORD_LIBRARY: RiskyEntry[] = [
  { category: "Financial Incentives", weight: "medium", phrases: ["cash offer", "quick cash", "guaranteed price", "fast payout", "instant cash"] },
  { category: "Urgency / Scarcity", weight: "high", phrases: ["last chance", "final reminder", "act now", "hurry", "limited time", "only today", "one last time", "must act now"] },
  { category: "Overly Promotional", weight: "medium", phrases: ["free", "bonus", "win", "prize", "reward", "exclusive deal"] },
  { category: "Over-specific Claims", weight: "high", phrases: ["buyer for your exact home", "immediate sale", "instant offer", "guaranteed buyer", "your home will sell"] },
  { category: "Link-heavy / Shortened URLs", weight: "high", phrases: ["bit.ly", "tinyurl", "goo.gl", "t.co", "ow.ly"] },
  { category: "Industry-sensitive", weight: "high", phrases: ["foreclosure", "auction", "debt", "loan", "bankruptcy", "lien"] },
  { category: "Misleading / Over-promising", weight: "high", phrases: ["no risk", "100% approved", "guaranteed offer", "we will buy"] },
];

export interface RiskyHit { phrase: string; category: RiskyCategory; severity: Severity; }
export type CarrierRiskLevel = "Low" | "Medium" | "High" | "Critical";

export function scanRiskyWords(text: string): { hits: RiskyHit[]; level: CarrierRiskLevel } {
  const lower = text.toLowerCase();
  const hits: RiskyHit[] = [];
  for (const entry of RISKY_WORD_LIBRARY) {
    for (const p of entry.phrases) {
      const re = new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (re.test(lower)) hits.push({ phrase: p, category: entry.category, severity: entry.weight });
    }
  }
  // extra: multiple URLs in one message
  const urlCount = (text.match(/https?:\/\/|www\.|#link#/gi) || []).length;
  if (urlCount >= 2) hits.push({ phrase: `${urlCount} links`, category: "Link-heavy / Shortened URLs", severity: "medium" });

  // address / phone leakage
  if (/\b\d{1,5}\s+[A-Z][a-z]+\s+(st|street|ave|avenue|rd|road|blvd|ln|lane|dr|drive)\b/i.test(text))
    hits.push({ phrase: "street address", category: "Excessive Personalization", severity: "medium" });
  if (/\b(\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/.test(text))
    hits.push({ phrase: "phone number", category: "Excessive Personalization", severity: "medium" });

  const score = hits.reduce((a, h) => a + (h.severity === "critical" ? 40 : h.severity === "high" ? 20 : h.severity === "medium" ? 8 : 3), 0);
  const level: CarrierRiskLevel = score >= 40 ? "Critical" : score >= 20 ? "High" : score >= 8 ? "Medium" : "Low";
  return { hits, level };
}

// ---------- Rules ----------
export const RULES: ComplianceRule[] = [
  {
    id: "tcpa-stop",
    law: "TCPA",
    title: "Opt-out keyword required",
    description: "TCPA & CTIA require a clear opt-out instruction (STOP) in marketing SMS, especially on the first message of a sequence.",
    severity: "critical",
    check: (t, ctx) => (hasStop(t) ? null : ctx?.sendStage === 1
      ? "Missing STOP opt-out language on first send."
      : "No STOP opt-out language detected."),
  },
  {
    id: "ctia-help",
    law: "CTIA",
    title: "HELP keyword recommended",
    description: "CTIA guidelines recommend HELP instructions on the initial message of a campaign.",
    severity: "medium",
    check: (t, ctx) => (ctx?.sendStage === 1 && !hasHelp(t) ? "Initial send is missing HELP keyword guidance." : null),
  },
  {
    id: "tcpa-sender-id",
    law: "TCPA",
    title: "Sender identification",
    description: "Marketing SMS must identify the sender (brand or program name).",
    severity: "high",
    check: (t, ctx) => (hasBrandIdent(t, ctx?.brand) ? null : "Sender / brand name not present in message body."),
  },
  {
    id: "ctia-shaft",
    law: "CTIA",
    title: "SHAFT-C prohibited content",
    description: "Sex, Hate, Alcohol, Firearms, Tobacco, Cannabis content is restricted by carriers under CTIA guidelines.",
    severity: "critical",
    check: (t) => (SHAFT_C.test(t) ? "Contains restricted SHAFT-C content." : null),
  },
  {
    id: "ftc-deceptive",
    law: "FTC",
    title: "Deceptive / unsubstantiated claim",
    description: "FTC Act §5 prohibits unfair or deceptive acts. Avoid guarantees and unsubstantiated claims.",
    severity: "high",
    check: (t) => (DECEPTIVE.test(t) ? "Potentially deceptive or unsubstantiated claim detected." : null),
  },
  {
    id: "10dlc-shortener",
    law: "10DLC",
    title: "Public URL shortener",
    description: "Carriers (10DLC) block or filter public URL shorteners. Use a branded short domain.",
    severity: "high",
    check: (t) => (URL_SHORTENER.test(t) ? "Public URL shortener detected — high carrier filtering risk." : null),
  },
  {
    id: "tcpa-quiet-hours",
    law: "TCPA",
    title: "Quiet hours scheduling",
    description: "TCPA prohibits marketing calls/texts outside 8:00am–9:00pm recipient local time. Enforced at send-time, but copy that implies overnight sending is risky.",
    severity: "medium",
    check: (t) => (/\b(midnight|3am|2am|tonight at 11|after hours)\b/i.test(t) ? "Copy implies an overnight send window." : null),
  },
  {
    id: "carrier-caps",
    law: "10DLC",
    title: "Shouting / ALL CAPS",
    description: "Long ALL-CAPS runs are a spam signal and reduce deliverability.",
    severity: "low",
    check: (t) => (ALL_CAPS_RUN.test(t) ? "Long ALL-CAPS run detected." : null),
  },
  {
    id: "carrier-punct",
    law: "10DLC",
    title: "Excessive punctuation",
    description: "Repeated !!! or ??? trigger spam filters.",
    severity: "low",
    check: (t) => (EXCESS_PUNCT.test(t) ? "Excessive punctuation detected." : null),
  },
  {
    id: "carrier-emoji",
    law: "10DLC",
    title: "Emoji usage",
    description: "Emojis force UCS-2 encoding which halves the per-segment budget and increases billing risk.",
    severity: "low",
    check: (t) => (EMOJI.test(t) ? "Emoji present — switches encoding to UCS-2 (70-char segments)." : null),
  },
  {
    id: "tcpa-char-budget",
    law: "TCPA",
    title: "Character budget (≤155 safe)",
    description: "Messages expanding above 160 GSM-7 chars are billed as multi-segment and increase complaint risk.",
    severity: "medium",
    check: (t, ctx) => {
      const expanded = ctx?.estimatedExpandedLength ?? t.length;
      if (expanded > 160) return `Expanded length ${expanded} exceeds single-segment budget (160).`;
      if (expanded > 155) return `Expanded length ${expanded} is in borderline 2X-billing zone.`;
      return null;
    },
  },
  {
    id: "state-fl-disclosure",
    law: "State",
    title: "State mini-TCPA exposure (FL/OK/WA)",
    description: "Florida (FTSA), Oklahoma (OTSA), and Washington (CEMA) have private right of action. Copy that implies prerecorded/automated outreach without prior express written consent increases exposure.",
    severity: "high",
    check: (t) => (/\b(auto[- ]?dialer|robocall|prerecorded|automated message)\b/i.test(t) ? "Copy references automated/prerecorded outreach — verify PEWC consent record." : null),
  },
  {
    id: "canspam-relevance",
    law: "CAN-SPAM",
    title: "Subject relevance",
    description: "CAN-SPAM applies to commercial messages: do not mislead the recipient about the offer.",
    severity: "medium",
    check: (t) => (/\b(re:|fwd:|account\s+update|order\s+#)/i.test(t) ? "Transactional-style wording in a marketing message — possible CAN-SPAM deception." : null),
  },
  {
    id: "carrier-urgency",
    law: "10DLC",
    title: "Urgency / pressure phrasing",
    description: "Carrier filters and FTC guidance flag urgency/scarcity phrases like 'last chance', 'act now', 'final reminder'.",
    severity: "high",
    check: (t) => {
      const hits = scanRiskyWords(t).hits.filter((h) => h.category === "Urgency / Scarcity");
      return hits.length ? `Urgency phrase detected: ${hits.map((h) => `"${h.phrase}"`).join(", ")}.` : null;
    },
  },
  {
    id: "carrier-overpromise",
    law: "10DLC",
    title: "Over-promising / over-specific claim",
    description: "Phrases like 'your home will sell' or 'guaranteed buyer' are over-specific claims that draw carrier and FTC scrutiny.",
    severity: "high",
    check: (t) => {
      const hits = scanRiskyWords(t).hits.filter((h) => h.category === "Over-specific Claims" || h.category === "Misleading / Over-promising");
      return hits.length ? `Over-promise phrase detected: ${hits.map((h) => `"${h.phrase}"`).join(", ")}.` : null;
    },
  },
  {
    id: "carrier-promo",
    law: "10DLC",
    title: "Overly promotional language",
    description: "Words like 'free', 'win', 'prize', 'bonus' increase carrier filtering risk.",
    severity: "medium",
    check: (t) => {
      const hits = scanRiskyWords(t).hits.filter((h) => h.category === "Overly Promotional" || h.category === "Financial Incentives");
      return hits.length ? `Promotional trigger words: ${hits.map((h) => `"${h.phrase}"`).join(", ")}.` : null;
    },
  },
  {
    id: "carrier-industry",
    law: "10DLC",
    title: "Industry-sensitive vocabulary",
    description: "Foreclosure, auction, debt, loan trigger heavier carrier scrutiny in the real-estate vertical.",
    severity: "high",
    check: (t) => {
      const hits = scanRiskyWords(t).hits.filter((h) => h.category === "Industry-sensitive");
      return hits.length ? `Industry-sensitive word(s): ${hits.map((h) => `"${h.phrase}"`).join(", ")}.` : null;
    },
  },
  {
    id: "carrier-multi-link",
    law: "10DLC",
    title: "Multiple links in one message",
    description: "More than one link per SMS is a strong spam-filter signal.",
    severity: "medium",
    check: (t) => {
      const n = (t.match(/https?:\/\/|www\.|#link#/gi) || []).length;
      return n >= 2 ? `${n} links detected in one message.` : null;
    },
  },
  {
    id: "carrier-pii",
    law: "10DLC",
    title: "Excessive personalization (PII)",
    description: "Including full street address or phone numbers in the body raises both filter and privacy risk.",
    severity: "medium",
    check: (t) => {
      const hits = scanRiskyWords(t).hits.filter((h) => h.category === "Excessive Personalization");
      return hits.length ? `PII pattern detected: ${hits.map((h) => h.phrase).join(", ")}.` : null;
    },
  },
  {
    id: "placeholder-safety",
    law: "10DLC",
    title: "Unsafe placeholder usage",
    description: "Only whitelisted placeholders (#fname#, #firstname#, #address_line1#, #location#, #link#, #customField1#) should appear. Unknown tokens render literally to recipients.",
    severity: "high",
    check: (t) => {
      const allowed = new Set(["fname","firstname","lname","lastname","address_line1","location","city","state","link","customfield1"]);
      const tokens = Array.from(t.matchAll(/#([a-zA-Z0-9_]+)#/g)).map((m) => m[1].toLowerCase());
      const bad = tokens.filter((tok) => !allowed.has(tok));
      return bad.length ? `Unknown placeholder(s): ${bad.map((b) => `#${b}#`).join(", ")}.` : null;
    },
  },
];

export interface ComplianceFinding {
  ruleId: string;
  law: ComplianceRule["law"];
  title: string;
  severity: Severity;
  message: string;
}

export interface ComplianceReport {
  score: number;          // 0–100
  grade: "A" | "B" | "C" | "D" | "F";
  findings: ComplianceFinding[];
  passed: number;
  total: number;
  riskyWords: RiskyHit[];
  carrierRisk: CarrierRiskLevel;
}

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 40, high: 20, medium: 10, low: 4, info: 1,
};

export function evaluateCompliance(text: string, ctx?: Partial<Creative>): ComplianceReport {
  const findings: ComplianceFinding[] = [];
  for (const r of RULES) {
    const msg = r.check(text, ctx);
    if (msg) findings.push({ ruleId: r.id, law: r.law, title: r.title, severity: r.severity, message: msg });
  }
  const penalty = findings.reduce((acc, f) => acc + SEVERITY_WEIGHT[f.severity], 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade: ComplianceReport["grade"] =
    score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
  const { hits, level } = scanRiskyWords(text);
  return { score, grade, findings, passed: RULES.length - findings.length, total: RULES.length, riskyWords: hits, carrierRisk: level };
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical", high: "High", medium: "Medium", low: "Low", info: "Info",
};
