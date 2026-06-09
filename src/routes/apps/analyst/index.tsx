import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { KpiCard } from "@/products/analyst/components/kpi-card";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { AiSummaryCard } from "@/products/analyst/components/ai-summary-card";
import { MiniSpark, TrendArea, TrendLine, BarsCategory } from "@/products/analyst/components/charts";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { DateRangePicker, type OverviewRange } from "@/products/analyst/components/date-range-picker";
import { ExportDialog, type ExportFormat } from "@/products/analyst/components/export-dialog";
import { useOverview } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { fmtNum, fmtPct, fmtUSD } from "@/products/analyst/lib/utils";
import { format, subDays } from "date-fns";
import { Activity, MessageSquare, MousePointerClick, Target, OctagonX, DollarSign, Heart, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

function defaultRange(): OverviewRange {
  const to = new Date();
  const from = subDays(to, 29);
  return { from: format(from, "yyyy-MM-dd"), to: format(to, "yyyy-MM-dd"), label: "Last 30 days" };
}

export const Route = createFileRoute("/apps/analyst/")({ component: Overview });

function Overview() {
  const [range, setRange] = useState<OverviewRange>(defaultRange);
  const [exportOpen, setExportOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useOverview({ from: range.from, to: range.to });
  if (isLoading) return <PageLoading />;
  if (isError || !data) return <PageLoading label="Failed to load overview. Is the API running?" />;

  const { campaigns, kpis, trend, aiSummary, phoneNumbers, platformList } = data;
  const healthy = campaigns.filter((c) => c.status === "Healthy").length;
  const warning = campaigns.filter((c) => c.status === "Warning").length;
  const critical = campaigns.filter((c) => c.status === "Critical").length;
  const profitable = campaigns.filter((c) => c.profitable).length;
  const unprofitable = campaigns.length - profitable;
  const phoneRisk = phoneNumbers.filter((p) => p.status === "At Risk").length;
  const platformRisk = platformList.filter((p) => p.risk === "High").length;
  const distribution = [
    { name: "Healthy", v: healthy },
    { name: "Warning", v: warning },
    { name: "Critical", v: critical },
  ];

  const handleExport = async (exportFormat: ExportFormat) => {
    const content = await api.exportOverview({ format: exportFormat, from: range.from, to: range.to });
    const mime = exportFormat === "json" ? "application/json" : exportFormat === "pdf" ? "application/pdf" : "text/csv";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `overview-${range.from}-${range.to}.${exportFormat}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Overview exported as ${exportFormat.toUpperCase()}`);
  };

  return (
    <>
      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        title="Export overview"
        description={`Export metrics for ${range.label} (${range.from} to ${range.to}).`}
        onExport={handleExport}
      />
      <PageHeader
        title="Overview"
        subtitle={`SMS intelligence · ${range.label} · ${campaigns.length} campaigns · ${phoneNumbers.length} numbers`}
        actions={
          <>
            <DateRangePicker value={range} onChange={(r) => { setRange(r); void refetch(); }} />
            <CtaButton variant="primary" onClick={() => setExportOpen(true)}>Export</CtaButton>
          </>
        }
      />
      <div className="px-6 pb-10 space-y-3">
        <AiSummaryCard>{aiSummary}</AiSummaryCard>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Messages Sent" value={fmtNum(kpis.messagesSent, { compact: true })} delta={kpis.messagesSentDelta} icon={MessageSquare} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.delivery }))} />} />
          <KpiCard label="Delivery Rate" value={fmtPct(kpis.deliveryRate)} delta={kpis.deliveryRateDelta} icon={Activity} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.delivery }))} />} />
          <KpiCard label="Click-Through" value={fmtPct(kpis.ctr)} delta={kpis.ctrDelta} icon={MousePointerClick} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.ctr }))} />} />
          <KpiCard label="Conversion Rate" value={fmtPct(kpis.conversionRate, 2)} delta={kpis.conversionRateDelta} icon={Target} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.conversion }))} />} />
          <KpiCard label="STOP Rate" value={fmtPct(kpis.stopRate, 2)} delta={kpis.stopRateDelta} deltaInverse icon={OctagonX} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.stop }))} />} />
          <KpiCard label="Net Profit" value={fmtUSD(kpis.netProfit)} delta={kpis.netProfitDelta} icon={DollarSign} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.profit }))} />} />
          <KpiCard label="Campaign Health" value={`${kpis.campaignHealth}`} icon={Heart} sparkline={<MiniSpark data={trend.map((t) => ({ v: 80 + t.delivery / 10 }))} />} />
          <KpiCard label="Compliance Risk" value={`${kpis.complianceRisk}`} icon={ShieldAlert} sparkline={<MiniSpark data={trend.map((t) => ({ v: t.stop * 8 }))} />} />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-7 gap-3">
          <StatusTile label="Healthy" value={healthy} tone="success" />
          <StatusTile label="Warning" value={warning} tone="warning" />
          <StatusTile label="Critical" value={critical} tone="destructive" />
          <StatusTile label="Profitable" value={profitable} tone="success" />
          <StatusTile label="Unprofitable" value={unprofitable} tone="destructive" />
          <StatusTile label="Phones at risk" value={phoneRisk} tone="destructive" />
          <StatusTile label="Platforms at risk" value={platformRisk} tone="warning" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Card><CardHeader title="Delivery Rate" subtitle="Last 30 days · % delivered" /><div className="p-4"><TrendArea data={trend} dataKey="delivery" label="Delivery %" /></div></Card>
          <Card><CardHeader title="Click-Through Rate" subtitle="Last 30 days · CTR %" /><div className="p-4"><TrendArea data={trend} dataKey="ctr" label="CTR %" /></div></Card>
          <Card><CardHeader title="Conversion Rate" subtitle="Last 30 days · Conv %" /><div className="p-4"><TrendArea data={trend} dataKey="conversion" label="Conv %" /></div></Card>
          <Card><CardHeader title="STOP Rate" subtitle="Last 30 days" /><div className="p-4"><TrendLine data={trend} dataKey="stop" /></div></Card>
          <Card><CardHeader title="Net Profit" subtitle="Last 30 days · USD" /><div className="p-4"><TrendArea data={trend} dataKey="profit" label="Profit" /></div></Card>
          <Card><CardHeader title="Campaign Health Distribution" /><div className="p-4"><BarsCategory data={distribution} dataKey="v" /></div></Card>
        </div>
        <Card>
          <CardHeader title="Top campaigns needing attention" action={<Link to="/apps/analyst/campaigns" className="text-xs text-primary hover:underline">View all →</Link>} />
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 text-left">Campaign</th><th className="px-4 text-left">Client</th><th className="px-4 text-left">Status</th>
                <th className="px-4 text-right">STOP</th><th className="px-4 text-right">Delivery</th><th className="px-4 text-right">Net Profit</th><th className="px-4 text-left">Recommended</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.filter((c) => c.status !== "Healthy").slice(0, 5).map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0 h-12 hover:bg-accent/40 transition-colors text-sm">
                  <td className="px-4"><Link to="/apps/analyst/campaigns/$id" params={{ id: c.id }} className="font-medium hover:text-primary">{c.name}</Link></td>
                  <td className="px-4 text-muted-foreground">{c.client}</td>
                  <td className="px-4"><Badge tone={c.status === "Critical" ? "destructive" : "warning"}>{c.status}</Badge></td>
                  <td className="px-4 text-right tabular-nums">{fmtPct(c.stopRate, 2)}</td>
                  <td className="px-4 text-right tabular-nums">{fmtPct(c.deliveryRate)}</td>
                  <td className={`px-4 text-right tabular-nums ${c.netProfit < 0 ? "text-destructive" : ""}`}>{fmtUSD(c.netProfit)}</td>
                  <td className="px-4 text-xs text-muted-foreground">{c.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}

function StatusTile({ label, value, tone }: { label: string; value: number; tone: "success" | "warning" | "destructive" }) {
  const colors = { success: "text-success", warning: "text-warning-foreground", destructive: "text-destructive" } as const;
  return (
    <Card className="p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${colors[tone]}`}>{value}</div>
    </Card>
  );
}
