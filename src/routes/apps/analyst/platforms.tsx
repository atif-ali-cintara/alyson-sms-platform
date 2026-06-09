import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { usePlatforms } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { fmtPct } from "@/products/analyst/lib/utils";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/analyst/platforms")({ component: PlatformsPage });

function PlatformsPage() {
  const { data: platformList = [], isLoading } = usePlatforms();

  if (isLoading) return <PageLoading />;

  const compare = () => {
    toast.info(`Comparing ${platformList.length} platforms — see table below for delivery, cost, and compliance.`);
  };

  return (
    <>
      <PageHeader title="Platforms" subtitle="Compare sending platforms by compliance performance, cost, and profitability." actions={<CtaButton variant="primary" onClick={compare}>Compare</CtaButton>} />
      <div className="px-6 pb-10 space-y-3">
        <Card className="p-4 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-start gap-3">
            <Sparkles className="h-4 w-4 text-primary mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold">AI Platform Recommendation:</span>{" "}
              {platformList[0]?.name} leads on compliance ({platformList[0]?.compliancePerf}). Telnyx remains lowest cost per message.
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {platformList.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">{p.name}</h3>
                  <div className="text-xs text-muted-foreground mt-0.5">${p.costPerMsg.toFixed(4)}/msg</div>
                </div>
                <Badge tone={statusTone(p.risk)}>{p.risk} risk</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <Stat label="Delivery" value={fmtPct(p.deliveryRate)} />
                <Stat label="Compliance" value={`${p.compliancePerf}`} />
                <Stat label="Profitability" value={`${p.profitability > 0 ? "+" : ""}${p.profitability}`} />
                <Stat label="Alerts" value={`${p.alerts}`} />
              </div>
              <div className="mt-4 pt-4 border-t border-border space-y-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Best verticals</div>
                  <div className="flex flex-wrap gap-1 mt-1">{p.bestVerticals.map((v) => <Badge key={v} tone="brand">{v}</Badge>)}</div>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <CtaButton variant="secondary" onClick={() => void api.platformOverride(p.id, "Manual override for next send").then(() => toast.success("Override logged")).catch(() => toast.error("Override failed"))}>Override</CtaButton>
                <CtaButton variant="primary" onClick={() => void api.usePlatform(p.id).then(() => toast.success(`${p.name} set for next campaign`)).catch(() => toast.error("Failed"))}>Use for next campaign</CtaButton>
              </div>
            </Card>
          ))}
        </div>
        <Card className="overflow-hidden">
          <CardHeader title="Platform comparison" />
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 text-left">Platform</th>
                <th className="px-4 text-right">Delivery</th>
                <th className="px-4 text-right">Cost/msg</th>
                <th className="px-4 text-right">Compliance</th>
                <th className="px-4 text-right">Profitability</th>
                <th className="px-4 text-left">Risk</th>
              </tr>
            </thead>
            <tbody>
              {platformList.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 h-12 text-sm hover:bg-accent/40">
                  <td className="px-4 font-medium">{p.name}</td>
                  <td className="px-4 text-right tabular-nums">{fmtPct(p.deliveryRate)}</td>
                  <td className="px-4 text-right tabular-nums">${p.costPerMsg.toFixed(4)}</td>
                  <td className="px-4 text-right tabular-nums">{p.compliancePerf}</td>
                  <td className="px-4 text-right tabular-nums">{p.profitability}</td>
                  <td className="px-4"><Badge tone={statusTone(p.risk)}>{p.risk}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
      <div className="text-lg font-semibold tabular-nums mt-0.5">{value}</div>
    </div>
  );
}
