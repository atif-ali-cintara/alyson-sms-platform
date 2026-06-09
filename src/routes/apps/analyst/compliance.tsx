import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useCompliance } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { ShieldCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/compliance")({ component: CompliancePage });

function CompliancePage() {
  const campaignId = "c_1";
  const { data, isLoading } = useCompliance(campaignId);
  const qc = useQueryClient();

  if (isLoading || !data) return <PageLoading />;

  const { criteria, riskBreakdown, requiredFixes, canSend } = data;
  const tone = canSend === "Yes" ? "success" : canSend === "Needs Review" ? "warning" : "destructive";

  const runCheck = async () => {
    try {
      await api.runComplianceCheck(campaignId);
      toast.success("Compliance check completed");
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
        subtitle="Pre-send checks combine internal SMS risk signals with Alyson Compliance API readiness data."
        actions={<CtaButton variant="primary" onClick={() => void runCheck()}>Run new check</CtaButton>}
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-3">
        <div className="space-y-3">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Pre-send check · Campaign ACQ-200</div>
                <h2 className="text-base font-semibold mt-1 flex items-center gap-2">
                  Can send: <Badge tone={tone}>{canSend}</Badge>
                </h2>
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
                <p className="text-xs text-foreground/90 mt-1.5">Admin override requires a written reason. All overrides are logged in the audit trail.</p>
              </div>
            )}
          </Card>
          <Card className="overflow-hidden">
            <CardHeader title="Compliance criteria" subtitle="Alyson Compliance API integrates company, landing page, consent, and vendor readiness checks." />
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Criterion</th>
                  <th className="px-4 text-left">Source</th>
                  <th className="px-4 text-right">Score</th>
                  <th className="px-4 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {criteria.map((c) => (
                  <tr key={c.label} className="border-b border-border last:border-0 h-12 hover:bg-accent/40 text-sm">
                    <td className="px-4 font-medium flex items-center gap-2 h-12">
                      {c.status === "Approved" || c.status === "Safe" ? <CheckCircle2 className="h-4 w-4 text-success" /> : c.status === "Needs Review" || c.status === "Warning" ? <AlertTriangle className="h-4 w-4 text-warning-foreground" /> : <ShieldCheck className="h-4 w-4 text-destructive" />}
                      {c.label}
                    </td>
                    <td className="px-4 text-xs text-muted-foreground">{c.source}</td>
                    <td className="px-4 text-right tabular-nums font-medium">{c.score}</td>
                    <td className="px-4"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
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
            <div className="text-sm font-semibold">Approval status</div>
            <div className="mt-3 space-y-2 text-sm">
              <Row label="Compliance API" value={<Badge tone="success">Approved</Badge>} />
              <Row label="Internal review" value={<Badge tone={canSend === "Yes" ? "success" : "warning"}>{canSend === "Yes" ? "Approved" : "Needs review"}</Badge>} />
              <Row label="Legal sign-off" value={<Badge tone="neutral">Not required</Badge>} />
              <Row label="Admin override" value={<Badge tone="neutral">None</Badge>} />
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
