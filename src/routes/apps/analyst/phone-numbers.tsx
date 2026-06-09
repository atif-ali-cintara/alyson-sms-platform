import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { usePhoneNumbers } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { fmtNum, fmtPct } from "@/products/analyst/lib/utils";
import { Phone, AlertTriangle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/phone-numbers")({ component: PhoneNumbersPage });

function PhoneNumbersPage() {
  const { data: phoneNumbers = [], isLoading } = usePhoneNumbers();
  const qc = useQueryClient();

  if (isLoading) return <PageLoading />;

  const ranked = [...phoneNumbers].sort((a, b) => b.reputation - a.reputation);
  const atRisk = phoneNumbers.filter((p) => p.status === "At Risk");

  const addNumber = async () => {
    try {
      await api.addPhoneNumber({ type: "10DLC" });
      toast.success("Phone number added to warm-up");
      void qc.invalidateQueries({ queryKey: ["phoneNumbers"] });
    } catch {
      toast.error("Failed to add number");
    }
  };

  return (
    <>
      <PageHeader
        title="Phone Numbers"
        subtitle={`${phoneNumbers.length} numbers in rotation · ${atRisk.length} at risk · STOP rate is the leading risk metric.`}
        actions={<CtaButton variant="primary" onClick={() => void addNumber()}><Phone className="h-3.5 w-3.5" />+ Add number</CtaButton>}
      />
      <div className="px-6 pb-10 space-y-3">
        {atRisk.length > 0 && (
          <Card className="p-4 border-destructive/30 bg-destructive/5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
              <div className="text-sm">
                <span className="font-semibold text-destructive">Auto-pause queued.</span>{" "}
                <span className="text-foreground/90">{atRisk.length} number(s) crossed thresholds. Approve via Recommendations.</span>
              </div>
            </div>
          </Card>
        )}
        <Card className="p-4 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-start gap-3">
            <Sparkles className="h-4 w-4 text-primary mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold">AI Recommendation:</span> Use{" "}
              <span className="font-mono text-xs">{ranked[0]?.number}</span> — reputation {ranked[0]?.reputation}, STOP {fmtPct(ranked[0]?.stopRate ?? 0, 2)}.
            </div>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <CardHeader title="Reputation ranking" subtitle="Sorted by reputation score · STOP rate weighted highest" />
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Number</th>
                  <th className="px-4 text-left">Type</th>
                  <th className="px-4 text-left">Status</th>
                  <th className="px-4 text-right">Reputation</th>
                  <th className="px-4 text-right">Delivery</th>
                  <th className="px-4 text-right">CTR</th>
                  <th className="px-4 text-right">STOP</th>
                  <th className="px-4 text-right">Recent vol</th>
                  <th className="px-4 text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0 h-12 hover:bg-accent/40 text-sm">
                    <td className="px-4 font-mono text-xs">{p.number}</td>
                    <td className="px-4 text-muted-foreground">{p.type}</td>
                    <td className="px-4"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                    <td className="px-4 text-right tabular-nums font-medium">{p.reputation}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(p.deliveryRate)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(p.ctr, 2)}</td>
                    <td className={`px-4 text-right tabular-nums ${p.stopRate > 2.5 ? "text-destructive font-medium" : ""}`}>{fmtPct(p.stopRate, 2)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(p.recentVolume, { compact: true })}</td>
                    <td className="px-4 text-xs text-muted-foreground">{p.recommendedAction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
