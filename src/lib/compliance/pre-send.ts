/**
 * Unified pre-send compliance gate — merges Compliance Agent entity readiness
 * with Creative Compliance TCPA/CTIA message rules.
 */
import {
  companies,
  consentChecks,
  landingPages,
  vendorReadiness,
  type Company,
  type Status,
} from "@/lib/compliance/entity-data";
import {
  evaluateCompliance,
  scanRiskyWords,
  SEVERITY_LABEL,
  type ComplianceReport,
  type Severity,
} from "@/lib/compliance/engine";

export type CanSend = "Yes" | "Needs Review" | "No";

export interface ComplianceCriterion {
  label: string;
  score: number;
  status: Status | "Safe" | "Warning";
  source: "Compliance Agent" | "Creative Compliance" | "Internal";
  href?: string;
  detail?: string;
}

export interface OperationalRisk {
  label: string;
  value: string;
  tone: "success" | "warning" | "destructive";
}

export interface PreSendComplianceReport {
  campaignId: string;
  companyId: string;
  companyName: string;
  messageBody: string;
  criteria: ComplianceCriterion[];
  riskBreakdown: OperationalRisk[];
  creativeReport: ComplianceReport;
  requiredFixes: string[];
  canSend: CanSend;
  entityBlocked: boolean;
  messageBlocked: boolean;
}

const CAMPAIGN_PROFILES: Record<
  string,
  { companyId: string; brand: string; messageBody: string; creativeId: number }
> = {
  c_1: {
    companyId: "co_003",
    brand: "Acme Motors",
    messageBody:
      "URGENT: ACT NOW! Final hours to claim your $500 reward! Click >> alyson.io/r/3b",
    creativeId: 2,
  },
};

function statusFromScore(score: number, blocked?: boolean): ComplianceCriterion["status"] {
  if (blocked) return "Blocked";
  if (score >= 85) return "Approved";
  if (score >= 70) return "Needs Review";
  if (score >= 50) return "Warning";
  return "Critical";
}

function entityCriterion(
  label: string,
  score: number,
  status: ComplianceCriterion["status"],
  href: string,
  detail?: string,
): ComplianceCriterion {
  return { label, score, status, source: "Compliance Agent", href, detail };
}

function buildEntityCriteria(company: Company): ComplianceCriterion[] {
  const lp = landingPages.find((p) => p.companyId === company.id);
  const consent = consentChecks.find((c) => c.companyId === company.id);
  const vendor = vendorReadiness.find((v) => v.companyId === company.id);

  const lpScore = lp?.score ?? 0;
  const consentScore = consent?.score ?? 0;
  const vendorScore = vendor?.score ?? company.scores.vendor;

  return [
    entityCriterion(
      "Company readiness",
      company.scores.compliance,
      company.status,
      `/apps/compliance/companies/${company.id}`,
      company.nextAction,
    ),
    entityCriterion(
      "Landing page QA",
      lpScore,
      lp?.status ?? statusFromScore(lpScore),
      "/apps/compliance/landing-qa",
      lp ? `${lp.url} — ${lp.fixes[0] ?? "No open fixes"}` : "No landing page on file",
    ),
    entityCriterion(
      "Consent QA",
      consentScore,
      consent?.status ?? statusFromScore(consentScore),
      "/apps/compliance/consent-qa",
      consent?.issues[0] ?? "Run consent scan",
    ),
    entityCriterion(
      "Vendor / KYC readiness",
      vendorScore,
      vendor?.status ?? statusFromScore(vendorScore),
      "/apps/compliance/vendors",
      vendor ? `${vendor.vendorId.replace("v_", "")} — ${vendor.nextStep}` : "Vendor profile missing",
    ),
  ];
}

function buildMessageCriteria(report: ComplianceReport): ComplianceCriterion[] {
  const critical = report.findings.filter((f) => f.severity === "critical").length;
  const status: ComplianceCriterion["status"] =
    report.score >= 80 ? "Safe" : report.score >= 60 ? "Warning" : critical > 0 ? "Critical" : "Needs Review";

  return [
    {
      label: "TCPA / CTIA message rules",
      score: report.score,
      status,
      source: "Creative Compliance",
      href: "/apps/creative/compliance",
      detail: `${report.passed}/${report.total} rules passed · Grade ${report.grade}`,
    },
    {
      label: "Carrier risky-word scan",
      score: report.carrierRisk === "Low" ? 95 : report.carrierRisk === "Medium" ? 72 : report.carrierRisk === "High" ? 48 : 20,
      status: report.carrierRisk === "Low" ? "Safe" : report.carrierRisk === "Medium" ? "Warning" : "Critical",
      source: "Creative Compliance",
      href: "/apps/creative/risk",
      detail: `${report.riskyWords.length} risky phrase hit(s) · ${report.carrierRisk} carrier risk`,
    },
  ];
}

function buildOperationalRisks(
  check: Record<string, unknown> | undefined,
  report: ComplianceReport,
): OperationalRisk[] {
  const tone = (risk: string): OperationalRisk["tone"] =>
    risk === "high" ? "destructive" : risk === "medium" ? "warning" : "success";

  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const fromDb: OperationalRisk[] = check
    ? [
        { label: "STOP rate risk", value: cap(String(check.stop_rate_risk ?? "low")), tone: tone(String(check.stop_rate_risk ?? "low")) },
        { label: "Spam complaint risk", value: cap(String(check.spam_complaint_risk ?? "low")), tone: tone(String(check.spam_complaint_risk ?? "low")) },
        { label: "Carrier filtering risk", value: cap(String(check.carrier_filtering_risk ?? "low")), tone: tone(String(check.carrier_filtering_risk ?? "low")) },
        { label: "TCPA / consent risk", value: cap(String(check.tcpa_consent_risk ?? "low")), tone: tone(String(check.tcpa_consent_risk ?? "low")) },
        { label: "Message copy risk", value: cap(String(check.copy_risk ?? "low")), tone: tone(String(check.copy_risk ?? "low")) },
      ]
    : [];

  return [
    ...fromDb,
    {
      label: "Creative rule violations",
      value: String(report.findings.length),
      tone: report.findings.some((f) => f.severity === "critical") ? "destructive" : report.findings.length ? "warning" : "success",
    },
  ];
}

function collectRequiredFixes(
  company: Company,
  report: ComplianceReport,
  check: Record<string, unknown> | undefined,
): string[] {
  const fixes: string[] = [];

  if (["Blocked", "Critical"].includes(company.status)) {
    fixes.push(`Resolve company blockers in Compliance Agent: ${company.nextAction}`);
  }

  const lp = landingPages.find((p) => p.companyId === company.id);
  if (lp && lp.status !== "Approved") fixes.push(...lp.fixes.slice(0, 2));

  const consent = consentChecks.find((c) => c.companyId === company.id);
  if (consent && consent.status !== "Approved") fixes.push(...consent.issues.slice(0, 2));

  for (const f of report.findings.filter((x) => x.severity === "critical" || x.severity === "high")) {
    fixes.push(`[${SEVERITY_LABEL[f.severity]}] ${f.title}: ${f.message}`);
  }

  if (check?.required_fixes) {
    try {
      const dbFixes = JSON.parse(String(check.required_fixes)) as string[];
      fixes.push(...dbFixes);
    } catch {
      /* ignore */
    }
  }

  return [...new Set(fixes)].slice(0, 8);
}

function decideCanSend(
  company: Company,
  report: ComplianceReport,
  check: Record<string, unknown> | undefined,
): { canSend: CanSend; entityBlocked: boolean; messageBlocked: boolean } {
  const entityBlocked = ["Blocked", "Critical"].includes(company.status) || company.scores.compliance < 50;
  const criticalFindings = report.findings.filter((f) => f.severity === "critical").length;
  const messageBlocked = criticalFindings > 0 || report.score < 40;

  if (entityBlocked || messageBlocked) {
    return { canSend: "No", entityBlocked, messageBlocked };
  }

  const needsReview =
    company.status === "Needs Review" ||
    company.status === "Warning" ||
    report.score < 75 ||
    report.findings.some((f) => f.severity === "high") ||
    String(check?.can_send ?? "") === "needs_review";

  if (needsReview) {
    return { canSend: "Needs Review", entityBlocked: false, messageBlocked: false };
  }

  return { canSend: "Yes", entityBlocked: false, messageBlocked: false };
}

export function buildPreSendReport(options: {
  campaignId?: string;
  messageBody?: string;
  brand?: string;
  companyId?: string;
  dbCheck?: Record<string, unknown>;
}): PreSendComplianceReport {
  const campaignId = options.campaignId ?? "c_1";
  const profile = CAMPAIGN_PROFILES[campaignId];
  const companyId = options.companyId ?? profile?.companyId ?? "co_003";
  const company = companies.find((c) => c.id === companyId) ?? companies[0]!;
  const messageBody = options.messageBody ?? profile?.messageBody ?? "";
  const brand = options.brand ?? profile?.brand ?? company.dbas[0];

  const creativeReport = evaluateCompliance(messageBody, { brand, sendStage: 1 });
  scanRiskyWords(messageBody); // included in creativeReport

  const criteria = [...buildEntityCriteria(company), ...buildMessageCriteria(creativeReport)];
  const riskBreakdown = buildOperationalRisks(options.dbCheck, creativeReport);
  const requiredFixes = collectRequiredFixes(company, creativeReport, options.dbCheck);
  const { canSend, entityBlocked, messageBlocked } = decideCanSend(company, creativeReport, options.dbCheck);

  return {
    campaignId,
    companyId: company.id,
    companyName: company.legalName,
    messageBody,
    criteria,
    riskBreakdown,
    creativeReport,
    requiredFixes,
    canSend,
    entityBlocked,
    messageBlocked,
  };
}

export function severityTone(s: Severity): "destructive" | "warning" | "neutral" {
  if (s === "critical" || s === "high") return "destructive";
  if (s === "medium") return "warning";
  return "neutral";
}
