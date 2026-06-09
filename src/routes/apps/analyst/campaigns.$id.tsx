import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { AiSummaryCard } from "@/products/analyst/components/ai-summary-card";
import { TrendArea, BarsCategory } from "@/products/analyst/components/charts";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useCampaign } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { fmtNum, fmtPct, fmtUSD } from "@/products/analyst/lib/utils";
import { ArrowLeft, Pause, RotateCw, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/campaigns/$id")({ component: CampaignDetail });

function CampaignDetail() {
  const { id } = Route.useParams();
  const { data: c, isLoading, isError } = useCampaign(id);
  const qc = useQueryClient();

  if (isLoading) return <PageLoading />;
  if (isError || !c) return <PageLoading label="Campaign not found" />;
  const totalRevenue = c.sends.reduce((s: number, x) => s + x.revenue, 0);
  const totalProfit = c.sends.reduce((s: number, x) => s + x.netProfit, 0);
  const totalStops = c.sends.reduce((s: number, x) => s + x.stops, 0);
  const totalDelivered = c.sends.reduce((s: number, x) => s + x.delivered, 0);

  const carriers = [
    { name: "Verizon", v: 92.4 }, { name: "AT&T", v: 89.1 }, { name: "T-Mobile", v: 95.2 },
    { name: "US Cellular", v: 90.8 }, { name: "Other", v: 87.3 },
  ];

  return (
    <>
      <div className="px-6 pt-6">
        <Link to="/apps/analyst/campaigns" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ArrowLeft className="h-3 w-3" /> Campaigns
        </Link>
      </div>
      <PageHeader
        title={c.name}
        subtitle={`${c.client} · ${c.vertical} · Platform ${c.platform} · ${c.phoneNumber}`}
        actions={
          <>
            <CtaButton variant="secondary" onClick={() => void api.rotateNumber(id).then(() => { toast.success("Phone number rotated"); void qc.invalidateQueries({ queryKey: ["campaign", id] }); }).catch(() => toast.error("Rotate failed"))}>
              <RotateCw className="h-3.5 w-3.5" />Rotate number
            </CtaButton>
            <CtaButton variant="secondary" onClick={() => void api.testCreative(id).then((r) => toast.success(r.message)).catch(() => toast.error("Test send failed"))}>
              <MessageSquareText className="h-3.5 w-3.5" />Test creative
            </CtaButton>
            <CtaButton variant="primary" onClick={() => void api.pauseCampaign(id).then((updated) => { toast.success(`Campaign ${updated.name} paused`); void qc.invalidateQueries({ queryKey: ["campaign", id] }); void qc.invalidateQueries({ queryKey: ["campaigns"] }); void qc.invalidateQueries({ queryKey: ["overview"] }); }).catch(() => toast.error("Pause failed"))}>
              <Pause className="h-3.5 w-3.5" />Pause campaign
            </CtaButton>
          </>
        }
      />
      <div className="px-6 pb-10 space-y-3">
        <AiSummaryCard title="AI Recommendation">
          {c.status === "Critical"
            ? `STOP rate is ${fmtPct(c.stopRate, 2)} (above 2% threshold). Recommend pausing ${c.name}, rotating ${c.phoneNumber}, and replacing the urgency creative variant. Expected impact: avoid ~$8.4k in carrier filtering losses and protect ${c.platform} reputation.`
            : c.status === "Warning"
            ? `Delivery is healthy but STOP rate trending up. Recommend testing a personalized creative against current and watching ${c.phoneNumber} reputation closely.`
            : `Campaign is healthy and ${c.profitable ? "profitable" : "needs revenue review"}. Consider scaling +20% next send.`}
        </AiSummaryCard>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Mini label="Status" value={<Badge tone={statusTone(c.status)}>{c.status}</Badge>} />
          <Mini label="Messages sent" value={fmtNum(c.messagesSent)} />
          <Mini label="Delivered" value={fmtNum(totalDelivered)} sub={fmtPct(c.deliveryRate)} />
          <Mini label="Net profit" value={fmtUSD(totalProfit)} sub={`Revenue ${fmtUSD(totalRevenue)}`} />
          <Mini label="STOPs" value={fmtNum(totalStops)} sub={fmtPct(c.stopRate, 2)} />
          <Mini label="CTR" value={fmtPct(c.ctr, 2)} />
          <Mini label="Performance" value={`${c.performanceScore}`} />
          <Mini label="Compliance" value={`${c.complianceScore}`} />
        </div>

        <Card>
          <CardHeader title="Send-by-send funnel" subtitle="Records → delivered → clicks → conversions → revenue" />
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Send</th>
                  <th className="px-4 text-left">Date</th>
                  <th className="px-4 text-right">Uploaded</th>
                  <th className="px-4 text-right">Attempted</th>
                  <th className="px-4 text-right">Delivered</th>
                  <th className="px-4 text-right">Clicks</th>
                  <th className="px-4 text-right">Replies</th>
                  <th className="px-4 text-right">Positive</th>
                  <th className="px-4 text-right">Qualified</th>
                  <th className="px-4 text-right">Revenue</th>
                  <th className="px-4 text-right">Net Profit</th>
                  <th className="px-4 text-right">STOPs</th>
                </tr>
              </thead>
              <tbody>
                {c.sends.map((s) => (
                  <tr key={s.sendNumber} className="border-b border-border last:border-0 h-12 text-sm hover:bg-accent/40">
                    <td className="px-4 font-medium">Send #{s.sendNumber}</td>
                    <td className="px-4 text-muted-foreground">{s.date}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.uploaded)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.attempted)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.delivered)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.clicks)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.replies)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.positiveReplies)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.qualifiedLeads)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtUSD(s.revenue)}</td>
                    <td className={`px-4 text-right tabular-nums ${s.netProfit < 0 ? "text-destructive" : ""}`}>{fmtUSD(s.netProfit)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(s.stops)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Card>
            <CardHeader title="Profit by send" />
            <div className="p-4"><BarsCategory data={c.sends.map((s) => ({ name: `#${s.sendNumber}`, v: s.netProfit }))} dataKey="v" /></div>
          </Card>
          <Card>
            <CardHeader title="Delivery by carrier" />
            <div className="p-4"><BarsCategory data={carriers} dataKey="v" /></div>
          </Card>
          <Card>
            <CardHeader title="STOP rate trend (last 30d)" />
            <div className="p-4"><TrendArea data={c.sends.map((s) => ({ date: s.date, v: +(s.stops / s.delivered * 100).toFixed(2) }))} dataKey="v" label="STOP %" /></div>
          </Card>
          <Card>
            <CardHeader title="CTR by creative" />
            <div className="p-4"><BarsCategory data={[
              { name: "Creative A", v: 6.2 },
              { name: "Creative B", v: 9.1 },
              { name: "Creative C", v: 4.0 },
              { name: "Creative D", v: 7.4 },
            ]} dataKey="v" /></div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Mini({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card className="p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </Card>
  );
}
