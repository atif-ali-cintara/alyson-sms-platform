import { buildPreSendReport } from "../src/lib/compliance/pre-send.js";

export function getUnifiedCompliance(
  db: { prepare: (sql: string) => { get: (...args: unknown[]) => unknown } },
  campaignId = "c_1",
) {
  const check = db
    .prepare("SELECT * FROM compliance_check_results WHERE campaign_id = ? ORDER BY checked_at DESC LIMIT 1")
    .get(campaignId) as Record<string, unknown> | undefined;

  const report = buildPreSendReport({
    campaignId,
    dbCheck: check,
  });

  return {
    criteria: report.criteria,
    riskBreakdown: report.riskBreakdown,
    requiredFixes: report.requiredFixes,
    canSend: report.canSend,
    campaignId: report.campaignId,
    checkId: check?.check_id,
    companyId: report.companyId,
    companyName: report.companyName,
    messageBody: report.messageBody,
    creativeReport: report.creativeReport,
    entityBlocked: report.entityBlocked,
    messageBlocked: report.messageBlocked,
  };
}
