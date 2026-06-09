import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useCompliance } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { SEVERITY_LABEL } from "@/lib/compliance/engine";
import { severityTone } from "@/lib/compliance/pre-send";
import { AlertTriangle, CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/compliance")({ component: CompliancePage });

function CompliancePage() {
  const campaignId = "c_1";
  const { data, isLoading } = useCompliance(campaignId);
  const qc = useQueryClient();

  if (isLoading || !data) return <PageLoading />;

  const {
    criteria,
    riskBreakdown,
    requiredFixes,
    canSend,
    companyName,
    companyId,
    messageBody,
    creativeReport,
    entityBlocked,
    messageBlocked,
  } = data as typeof data & {
    companyName?: string;
    companyId?: string;
    messageBody?: string;
    creativeReport?: { score: number; grade: string; findings: { severity: string; title: string; message: string; law: string }[] };
    entityBlocked?: boolean;
    messageBlocked?: boolean;
  };

  const tone = canSend === "Yes" ? "success" : canSend === "Needs Review" ? "warning" : "destructive";

  const runCheck = async () => {
    try {
      await api.runComplianceCheck(campaignId);
      toast.success("Unified compliance check completed");
      void qc.invalidateQueries({ queryKey: ["compliance", campaignId] });
    } catch {
      toast.error("Check failed");
    }
  };

  const approveSend = async () => {
    try {
      await api.approveSend(campaignId, canSend === "No" ? "Admin override for launch" : undefined);
      toast.success(canSend === "Needs Review" ? "Approved to send" : "Campaign cleared for launch");
      void qc.invalidateQueries({ queryKey: ["compliance", campaignId] });
    } catch {
      toast.error("Approval failed");
    }
  };

  return (
    <>
      <PageHeader
        title="Compliance Checks"
        subtitle="Pre-send gate merges Compliance Agent entity readiness with Creative Compliance TCPA/CTIA message rules."
        actions={<CtaButton variant="primary" onClick={() => void runCheck()}>Run unified check</CtaButton>}
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-3">
        <div className="space-y-3">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                  Pre-send check · Campaign ACQ-200 · {companyName ?? "Acme Auto Group LLC"}
                </div>
                <h2 className="text-base font-semibold mt-1 flex items-center gap-2">
                  Can send: <Badge tone={tone}>{canSend}</Badge>
                </h2>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {entityBlocked && <Badge tone="destructive">Entity blocked</Badge>}
                  {messageBlocked && <Badge tone="destructive">Message blocked</Badge>}
                  {creativeReport && (
                    <Badge tone={creativeReport.score >= 75 ? "success" : "warning"}>
                      Creative grade {creativeReport.grade} ({creativeReport.score}/100)
                    </Badge>
                  )}
                </div>
              </div>
              <CtaButton variant={canSend === "No" ? "secondary" : "primary"} disabled={canSend === "No"} onClick={() => void approveSend()}>
                {canSend === "No" ? "Blocked — admin override required" : canSend === "Needs Review" ? "Approve to send" : "Launch campaign"}
              </CtaButton>
            </div>
            {canSend === "No" && (
              <div className="mt-4 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm">
                <div className="flex items-center gap-2 font-medium text-destructive">
                  <AlertTriangle className="h-4 w-4" /> Critical risk — launch blocked
                </div>
                <p className="text-xs text-foreground/90 mt-1.5">
                  Fix entity issues in{" "}
                  <Link to="/apps/compliance" className="underline font-medium">Compliance Agent</Link>
                  {" "}or message violations in{" "}
                  <Link to="/apps/creative/compliance" className="underline font-medium">Creative Compliance</Link>
                  {" "}before sending.
                </p>
              </div>
            )}
          </Card>

          {messageBody && (
            <Card className="p-5">
              <div className="text-sm font-semibold mb-2">Campaign message under review</div>
              <p className="text-sm rounded-md bg-muted/50 p-3 font-mono leading-relaxed">{messageBody}</p>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader title="Unified compliance criteria" subtitle="Entity readiness from Compliance Agent + message rules from Creative Compliance." />
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Criterion</th>
                  <th className="px-4 text-left">Source</th>
                  <th className="px-4 text-right">Score</th>
                  <th className="px-4 text-left">Status</th>
                  <th className="px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {criteria.map((c) => (
                  <tr key={c.label} className="border-b border-border last:border-0 hover:bg-accent/40 text-sm">
                    <td className="px-4 font-medium">
                      <div className="flex items-center gap-2 h-12">
                        {c.status === "Approved" || c.status === "Safe" ? (
                          <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                        ) : c.status === "Needs Review" || c.status === "Warning" ? (
                          <AlertTriangle className="h-4 w-4 text-warning-foreground shrink-0" />
                        ) : (
                          <ShieldCheck className="h-4 w-4 text-destructive shrink-0" />
                        )}
                        <div>
                          <div>{c.label}</div>
                          {"detail" in c && c.detail && <div className="text-xs text-muted-foreground font-normal">{c.detail}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-xs text-muted-foreground">{c.source}</td>
                    <td className="px-4 text-right tabular-nums font-medium">{c.score}</td>
                    <td className="px-4"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                    <td className="px-4 text-right">
                      {"href" in c && c.href && (
                        <Link to={c.href} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                          Open <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {creativeReport && creativeReport.findings.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader title="TCPA / CTIA findings" subtitle="From shared Creative Compliance rule engine." />
              <ul className="divide-y divide-border">
                {creativeReport.findings.map((f) => (
                  <li key={f.title} className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge tone={severityTone(f.severity as "critical")}>{SEVERITY_LABEL[f.severity as keyof typeof SEVERITY_LABEL] ?? f.severity}</Badge>
                      <span className="font-medium">{f.title}</span>
                      <span className="text-xs text-muted-foreground">({f.law})</span>
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs">{f.message}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader title="Risk breakdown" />
            <table className="w-full">
              <tbody>
                {riskBreakdown.map((r) => (
                  <tr key={r.label} className="border-b border-border last:border-0 h-12 text-sm">
                    <td className="px-4">{r.label}</td>
                    <td className="px-4 text-right"><Badge tone={r.tone as never}>{r.value}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-3">
          <Card className="p-5">
            <div className="text-sm font-semibold">Required fixes</div>
            <ul className="mt-3 space-y-2 text-sm">
              {requiredFixes.map((fix) => (
                <li key={fix} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning-foreground mt-0.5 shrink-0" />
                  <span>{fix}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-semibold">Cross-product links</div>
            <div className="mt-3 space-y-2 text-sm">
              {companyId && (
                <Link to={`/apps/compliance/companies/${companyId}`} className="flex items-center justify-between hover:text-primary">
                  <span>Company profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link to="/apps/compliance/landing-qa" className="flex items-center justify-between hover:text-primary">
                <span>Landing page QA</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link to="/apps/creative/compliance" className="flex items-center justify-between hover:text-primary">
                <span>Creative compliance checker</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-semibold">Approval status</div>
            <div className="mt-3 space-y-2 text-sm">
              <Row label="Compliance Agent" value={<Badge tone={entityBlocked ? "destructive" : "success"}>{entityBlocked ? "Blocked" : "Approved"}</Badge>} />
              <Row label="Creative rules" value={<Badge tone={messageBlocked ? "destructive" : "success"}>{messageBlocked ? "Failed" : "Passed"}</Badge>} />
              <Row label="Internal review" value={<Badge tone={canSend === "Yes" ? "success" : "warning"}>{canSend === "Yes" ? "Approved" : "Needs review"}</Badge>} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex items-center justify-between"><span className="text-muted-foreground">{label}</span>{value}</div>;
}
