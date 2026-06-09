import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useCampaigns } from "@/products/analyst/lib/queries";
import { fmtPct, fmtUSD, fmtNum } from "@/products/analyst/lib/utils";
import { ChevronDown, Filter } from "lucide-react";
import { useState } from "react";
import { NewCampaignDialog } from "@/products/analyst/components/new-campaign-dialog";

export const Route = createFileRoute("/apps/analyst/campaigns/")({ component: CampaignsList });

function CampaignsList() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [vertFilter, setVertFilter] = useState("All");
  const [newOpen, setNewOpen] = useState(false);
  const { data: allCampaigns = [] } = useCampaigns();
  const { data: campaigns = [], isLoading } = useCampaigns({
    status: statusFilter !== "All" ? statusFilter : undefined,
    vertical: vertFilter !== "All" ? vertFilter : undefined,
  });

  if (isLoading) return <PageLoading />;

  const verticals = ["All", ...new Set(allCampaigns.map((c) => c.vertical))];

  return (
    <>
      <NewCampaignDialog open={newOpen} onOpenChange={setNewOpen} />
      <PageHeader
        title="Campaigns"
        subtitle={`${campaigns.length} active campaigns across platforms and verticals.`}
        actions={<CtaButton variant="primary" onClick={() => setNewOpen(true)}>+ New campaign</CtaButton>}
      />
      <div className="px-6 pb-10 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <CtaButton variant={statusFilter === "All" ? "secondary" : "dropdown-active"} onClick={() => setStatusFilter("All")}>
            <Filter className="h-3.5 w-3.5" />Status: {statusFilter}<ChevronDown className="h-3.5 w-3.5" />
          </CtaButton>
          {["All", "Healthy", "Warning", "Critical"].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${statusFilter === s ? "bg-tab-active-bg border-tab-active-stroke text-tab-active-text" : "bg-tab-idle-bg border-tab-idle-stroke text-tab-idle-text hover:bg-[#E9EFFB]"}`}>
              {s}
            </button>
          ))}
          <span className="mx-2 h-5 w-px bg-border" />
          {verticals.map((v) => (
            <button key={v} onClick={() => setVertFilter(v)}
              className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${vertFilter === v ? "bg-tab-active-bg border-tab-active-stroke text-tab-active-text" : "bg-tab-idle-bg border-tab-idle-stroke text-tab-idle-text hover:bg-[#E9EFFB]"}`}>
              {v}
            </button>
          ))}
        </div>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Campaign</th>
                  <th className="px-4 text-left">Client</th>
                  <th className="px-4 text-left">Vertical</th>
                  <th className="px-4 text-left">Status</th>
                  <th className="px-4 text-right">Sent</th>
                  <th className="px-4 text-right">Delivery</th>
                  <th className="px-4 text-right">CTR</th>
                  <th className="px-4 text-right">Conv</th>
                  <th className="px-4 text-right">STOP</th>
                  <th className="px-4 text-right">Net Profit</th>
                  <th className="px-4 text-right">Perf</th>
                  <th className="px-4 text-right">Compl</th>
                  <th className="px-4 text-left">Recommended</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 h-12 hover:bg-accent/40 transition-colors text-sm">
                    <td className="px-4"><Link to="/apps/analyst/campaigns/$id" params={{ id: c.id }} className="font-medium hover:text-primary">{c.name}</Link></td>
                    <td className="px-4 text-muted-foreground">{c.client}</td>
                    <td className="px-4 text-muted-foreground">{c.vertical}</td>
                    <td className="px-4 flex items-center gap-1 h-12">
                      <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                      {c.profitable && <Badge tone="success">$</Badge>}
                      {!c.compliant && <Badge tone="destructive">!</Badge>}
                    </td>
                    <td className="px-4 text-right tabular-nums">{fmtNum(c.messagesSent, { compact: true })}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(c.deliveryRate)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(c.ctr, 2)}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(c.conversionRate, 2)}</td>
                    <td className={`px-4 text-right tabular-nums ${c.stopRate > 2.5 ? "text-destructive font-medium" : ""}`}>{fmtPct(c.stopRate, 2)}</td>
                    <td className={`px-4 text-right tabular-nums ${c.netProfit < 0 ? "text-destructive" : ""}`}>{fmtUSD(c.netProfit)}</td>
                    <td className="px-4 text-right tabular-nums">{c.performanceScore}</td>
                    <td className="px-4 text-right tabular-nums">{c.complianceScore}</td>
                    <td className="px-4 text-xs text-muted-foreground">{c.recommendedAction}</td>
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
