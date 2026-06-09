import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { campaigns } from "@/products/capacity/lib/mockData";

export const Route = createFileRoute("/apps/capacity/campaigns")({
  head: () => ({ meta: [{ title: "Campaigns · Alyson" }] }),
  component: CampaignsPage,
});

function CampaignsPage() {
  return (
    <div>
      <PageHeader
        title="Campaigns"
        subtitle="Every drop, every metric. Click into a campaign for creative + drill-down."
        action={<button className="cta cta-primary">New campaign</button>}
      />
      <div className="px-6 pb-10">
        <Card>
          <CardHeader title="All campaigns" subtitle={`${campaigns.length} drops in the last 14 days`} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Campaign</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 text-right font-medium">Sends</th>
                  <th className="px-3 py-2.5 text-right font-medium">Delivered</th>
                  <th className="px-3 py-2.5 text-right font-medium">Bounce</th>
                  <th className="px-3 py-2.5 text-right font-medium">Unsub</th>
                  <th className="px-3 py-2.5 text-right font-medium">Leads</th>
                  <th className="px-3 py-2.5 text-right font-medium">CPL</th>
                  <th className="px-3 py-2.5 text-right font-medium">CPM</th>
                  <th className="px-3 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-5 py-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const dr = (c.delivered / c.sends) * 100;
                  const ur = (c.unsubs / c.delivered) * 100;
                  const br = (c.bounces / c.sends) * 100;
                  const cpm = (c.cost / c.sends) * 1000;
                  const cpl = c.cost / c.leads;
                  const status = ur > 8 ? "destructive" : br > 14 ? "warning" : "success";
                  return (
                    <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="font-medium text-foreground">{c.name}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{c.audience}</div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{c.date}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{c.sends.toLocaleString()}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{dr.toFixed(1)}%</td>
                      <td className={`px-3 py-3 text-right tabular-nums ${br > 1 ? "text-warning" : ""}`}>{br.toFixed(1)}%</td>
                      <td className={`px-3 py-3 text-right tabular-nums ${ur > 2.5 ? "text-destructive" : ""}`}>{ur.toFixed(2)}%</td>
                      <td className="px-3 py-3 text-right tabular-nums">{c.leads}</td>
                      <td className="px-3 py-3 text-right tabular-nums">${cpl.toFixed(2)}</td>
                      <td className={`px-3 py-3 text-right tabular-nums ${cpm > 0.10 * 1000 ? "text-warning" : ""}`}>${cpm.toFixed(2)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">${c.revenue.toLocaleString()}</td>
                      <td className="px-5 py-3 text-right">
                        <StatusPill tone={status as any}>{status === "success" ? "On track" : status === "warning" ? "At risk" : "Action needed"}</StatusPill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
