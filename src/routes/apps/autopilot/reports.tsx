import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { KpiCard } from "@/products/autopilot/components/kpi-card";
import { ChevronDown, Download } from "lucide-react";
import { fmtMoney, fmtNum, fmtPct } from "@/products/autopilot/lib/format";

export const Route = createFileRoute("/apps/autopilot/reports")({
  head: () => ({ meta: [{ title: "Reports — SMS Auto-Pilot" }, { name: "description", content: "Cross-campaign performance: delivery, CTR, leads, revenue, ROAS." }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const sends = 14820, delivered = 14140, bounces = 312, unsubs = 102;
  const klavClicks = 1962, gaClicks = 1812, leads = 412, revenue = 64890, cost = 2324;
  const credits = 14820;
  const m = (n: number, d: number) => (d ? n / d : 0);
  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={`${fmtNum(sends)} sends across 7 campaigns · ${fmtPct(95.4)} delivery · ${fmtMoney(revenue)} revenue.`}
        action={<NotConnectedButton variant="cta-secondary" integration="CSV export"><Download />Export</NotConnectedButton>}
      />
      <div className="px-6 flex items-center gap-2 pb-3 flex-wrap">
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">Last 30 days<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All campaigns<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All drops<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">Klaviyo<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All sends<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All sequences<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All sources<ChevronDown /></NotConnectedButton>
      </div>
      <div className="px-6 pb-10 space-y-3">
        <Section title="Delivery">
          <Grid>
            <KpiCard label="Sends" value={fmtNum(sends)} sparkline={[8,10,12,13,13,14,14]} />
            <KpiCard label="Delivered" value={fmtNum(delivered)} sparkline={[7,9,11,12,12,13,14]} />
            <KpiCard label="Delivery rate" value={fmtPct(m(delivered,sends)*100)} delta="+0.2pp" sparkline={[93,94,94,95,95,95,95]} />
            <KpiCard label="Bounces" value={fmtNum(bounces)} delta="-3.1%" deltaTone="success" sparkline={[420,400,380,360,340,320,312]} />
            <KpiCard label="Bounce rate" value={fmtPct(m(bounces,sends)*100)} delta="-0.04pp" deltaTone="success" sparkline={[2.6,2.5,2.4,2.3,2.2,2.1,2.1]} />
            <KpiCard label="Unsubscribes" value={fmtNum(unsubs)} sparkline={[140,130,125,118,112,108,102]} />
            <KpiCard label="Unsubscribe rate" value={fmtPct(m(unsubs,sends)*100)} deltaTone="success" delta="-0.04pp" sparkline={[1,0.9,0.85,0.82,0.78,0.74,0.71]} />
            <KpiCard label="Credits" value={fmtNum(credits)} sparkline={[8,10,12,13,13,14,14]} />
          </Grid>
        </Section>
        <Section title="Engagement">
          <Grid>
            <KpiCard label="Klaviyo clicks" value={fmtNum(klavClicks)} sparkline={[800,1000,1200,1400,1600,1800,1962]} />
            <KpiCard label="Klaviyo CTR" value={fmtPct(m(klavClicks,delivered)*100)} delta="+0.5pp" sparkline={[10,11,11,12,12,13,13.9]} />
            <KpiCard label="GA clicks" value={fmtNum(gaClicks)} sparkline={[700,950,1150,1330,1480,1620,1812]} />
            <KpiCard label="GA CTR" value={fmtPct(m(gaClicks,delivered)*100)} sparkline={[9,10,10,11,12,12,12.8]} />
          </Grid>
        </Section>
        <Section title="Leads & revenue">
          <Grid>
            <KpiCard label="Leads" value={fmtNum(leads)} delta="+1.8%" sparkline={[210,260,300,340,370,392,412]} />
            <KpiCard label="Lead rate" value={fmtPct(m(leads,delivered)*100)} delta="+0.1pp" sparkline={[1.8,2.0,2.2,2.4,2.6,2.8,2.9]} />
            <KpiCard label="GA CVR" value={fmtPct(m(leads,gaClicks)*100)} sparkline={[18,20,21,22,23,23,22.7]} />
            <KpiCard label="Revenue" value={fmtMoney(revenue)} delta="+12.4%" sparkline={[20,28,34,42,50,58,65]} />
          </Grid>
        </Section>
        <Section title="Efficiency">
          <Grid>
            <KpiCard label="RPL" value={fmtMoney(m(revenue,leads))} sparkline={[120,130,140,148,152,156,158]} />
            <KpiCard label="RPM" value={fmtMoney(m(revenue,sends)*1000)} sparkline={[3,3.5,4,4.2,4.3,4.4,4.4]} />
            <KpiCard label="RPC" value={fmtMoney(m(revenue,klavClicks))} sparkline={[28,30,32,33,33,33,33]} />
            <KpiCard label="Cost" value={fmtMoney(cost)} delta="-3.1%" deltaTone="success" sparkline={[820,710,640,580,520,490,412]} />
            <KpiCard label="CPL" value={fmtMoney(m(cost,leads))} deltaTone="success" delta="-0.4" sparkline={[7,6.5,6.2,6.0,5.9,5.7,5.6]} />
            <KpiCard label="CPM" value={fmtMoney(m(cost,sends)*1000)} sparkline={[0.18,0.17,0.17,0.16,0.16,0.16,0.16]} />
            <KpiCard label="CPC" value={fmtMoney(m(cost,klavClicks))} sparkline={[1.4,1.3,1.25,1.20,1.18,1.16,1.18]} />
            <KpiCard label="ROAS" value={`${(revenue / cost).toFixed(1)}×`} delta="+1.4×" sparkline={[14,16,19,22,24,26,27.9]} />
          </Grid>
        </Section>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-semibold mb-2">{title}</h2>
      {children}
    </div>
  );
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{children}</div>;
}
