import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  DollarSign,
  Send,
  TrendingUp,
  ShieldAlert,
  Users,
  Megaphone,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { Sparkline } from "@/products/capacity/components/Sparkline";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import {
  campaigns,
  cplSeries,
  cpmSeries,
  deliveryRateSeries,
  optoutSeries,
  platforms,
  replies,
  sendsByDay,
} from "@/products/capacity/lib/mockData";

export const Route = createFileRoute("/apps/capacity/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Alyson Capacity Planner" },
      { name: "description", content: "Real-time SMS capacity, compliance, and ROAS overview." },
    ],
  }),
  component: DashboardPage,
});

const trendData = sendsByDay.map((v, i) => ({
  day: `D${i + 1}`,
  sends: v,
  delivered: Math.round(v * (deliveryRateSeries[i] / 100)),
}));

const platformBars = platforms.map((p) => ({
  name: p.name,
  used: p.dailyUsed,
  remaining: Math.max(p.dailyCap - p.dailyUsed, 0),
}));

function DashboardPage() {
  const totalSends = campaigns.reduce((a, c) => a + c.sends, 0);
  const totalLeads = campaigns.reduce((a, c) => a + c.leads, 0);
  const totalRevenue = campaigns.reduce((a, c) => a + c.revenue, 0);
  const totalCost = campaigns.reduce((a, c) => a + c.cost, 0);
  const totalUnsub = campaigns.reduce((a, c) => a + c.unsubs, 0);
  const totalDelivered = campaigns.reduce((a, c) => a + c.delivered, 0);
  const totalBounces = campaigns.reduce((a, c) => a + c.bounces, 0);
  const deliveryRate = (totalDelivered / totalSends) * 100;
  const unsubRate = (totalUnsub / totalDelivered) * 100;
  const bounceRate = (totalBounces / totalSends) * 100;
  const cpl = totalCost / totalLeads;
  const cpm = (totalCost / totalSends) * 1000;
  const roas = (totalRevenue / totalCost) * 100;

  const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

  return (
    <div>
      <PageHeader
        title="Capacity & Performance"
        subtitle="Real-time signal across SMS platforms · 6 active campaigns · 9,246 contacts in the active window."
        action={
          <div className="flex items-center gap-2">
            <button className="cta cta-secondary">Last 14 days</button>
            <button className="cta cta-primary">New campaign</button>
          </div>
        }
      />

      <div className="px-6 pb-10">
        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <KpiCard
            label="Sends"
            icon={Send}
            value={fmt(totalSends)}
            delta="+12.4%"
            sparkline={<Sparkline data={sendsByDay} />}
          />
          <KpiCard
            label="Delivery Rate"
            icon={Activity}
            value={`${deliveryRate.toFixed(1)}%`}
            delta="-7.2%"
            deltaTone="negative"
            sparkline={<Sparkline data={deliveryRateSeries} color="var(--chart-2)" />}
          />
          <KpiCard
            label="Unsub Rate"
            icon={AlertTriangle}
            value={`${unsubRate.toFixed(2)}%`}
            delta="Above 2.5% threshold"
            deltaTone="negative"
            sparkline={<Sparkline data={optoutSeries} color="var(--destructive)" />}
          />
          <KpiCard
            label="Bounce Rate"
            icon={ShieldAlert}
            value={`${bounceRate.toFixed(2)}%`}
            delta="Above 1% threshold"
            deltaTone="warning"
            sparkline={<Sparkline data={[12, 13, 13, 14, 14.4, 16.9, 14.3, 14.7, 15, 14.5]} color="var(--warning)" />}
          />
          <KpiCard
            label="CPL"
            icon={DollarSign}
            value={`$${cpl.toFixed(2)}`}
            delta="-9.1%"
            deltaTone="positive"
            sparkline={<Sparkline data={cplSeries} color="var(--chart-2)" />}
          />
          <KpiCard
            label="ROAS"
            icon={TrendingUp}
            value={`${roas.toFixed(0)}%`}
            delta="+218%"
            deltaTone="positive"
            sparkline={<Sparkline data={[540, 620, 590, 740, 970, 600, 1450, 2700]} color="var(--chart-2)" />}
          />
        </div>

        {/* Alerts strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <AlertCard
            tone="destructive"
            title="Unsubscribe rate exceeds 2.5%"
            body="Power Group send window is running hot. Consider rotating creative or trimming the audience by recency."
          />
          <AlertCard
            tone="warning"
            title="Attentive at 96% of monthly cap"
            body="Redirect tomorrow's drop to Postscript or Twilio Direct to avoid throttling."
          />
          <AlertCard
            tone="info"
            title="2 potential litigators flagged"
            body="Replies contain TCPA / attorney language. Review and add to global suppression."
          />
        </div>

        {/* Big chart + capacity */}
        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Sends vs delivered"
              subtitle="Daily volume across all platforms · last 14 days"
              right={
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <LegendDot color="var(--primary)" /> Sends
                  <LegendDot color="var(--chart-2)" /> Delivered
                </div>
              }
            />
            <div className="h-72 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                  <Tooltip
                    contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                    cursor={{ stroke: "var(--border)" }}
                  />
                  <Area type="monotone" dataKey="sends" stroke="var(--primary)" strokeWidth={2} fill="url(#g1)" />
                  <Area type="monotone" dataKey="delivered" stroke="var(--chart-2)" strokeWidth={2} fill="url(#g2)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Platform capacity" subtitle="Daily credits used vs remaining" />
            <div className="h-72 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformBars} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                  <YAxis type="category" dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <Tooltip
                    contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                    cursor={{ fill: "var(--muted)" }}
                  />
                  <Bar dataKey="used" stackId="a" fill="var(--primary)" radius={[4, 0, 0, 4]} />
                  <Bar dataKey="remaining" stackId="a" fill="var(--muted)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Bottom row: campaigns table + replies */}
        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Recent campaigns"
              subtitle="Performance across the last 6 drops"
              right={<button className="cta cta-secondary">View all</button>}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-2.5 font-medium">Campaign</th>
                    <th className="px-3 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 text-right font-medium">Sends</th>
                    <th className="px-3 py-2.5 text-right font-medium">Delivery</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unsub</th>
                    <th className="px-3 py-2.5 text-right font-medium">Leads</th>
                    <th className="px-3 py-2.5 text-right font-medium">Revenue</th>
                    <th className="px-5 py-2.5 text-right font-medium">ROAS</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => {
                    const dr = (c.delivered / c.sends) * 100;
                    const ur = (c.unsubs / c.delivered) * 100;
                    const ro = (c.revenue / c.cost) * 100;
                    return (
                      <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                        <td className="px-5 py-3">
                          <div className="font-medium text-foreground">{c.name}</div>
                          <div className="font-mono text-[11px] text-muted-foreground">{c.audience}</div>
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{c.date}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{c.sends.toLocaleString()}</td>
                        <td className={`px-3 py-3 text-right tabular-nums ${dr < 90 ? "text-warning" : ""}`}>{dr.toFixed(1)}%</td>
                        <td className={`px-3 py-3 text-right tabular-nums ${ur > 2.5 ? "text-destructive" : ""}`}>{ur.toFixed(2)}%</td>
                        <td className="px-3 py-3 text-right tabular-nums">{c.leads}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{money(c.revenue)}</td>
                        <td className="px-5 py-3 text-right tabular-nums font-medium text-success">{ro.toFixed(0)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Inbound reply triage"
              subtitle="Auto-classified in real time"
              right={<StatusPill tone="info">Live</StatusPill>}
            />
            <ul className="divide-y divide-border">
              {replies.slice(0, 6).map((r, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3">
                  <ReplyDot c={r.classification} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{r.phone}</span>
                      <span className="text-[11px] text-muted-foreground">{r.date}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-foreground">{r.body}</p>
                    {r.reason && <p className="mt-0.5 text-[11px] text-muted-foreground">{r.reason}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Secondary metric strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="CPM" icon={DollarSign} value={`$${cpm.toFixed(2)}`} delta="-1.8%" deltaTone="positive" sparkline={<Sparkline data={cpmSeries} color="var(--chart-2)" />} />
          <KpiCard label="Audience pool" icon={Users} value="9,246" delta="-312 scrubbed" deltaTone="neutral" sparkline={<Sparkline data={[10200, 10100, 9900, 9700, 9550, 9400, 9300, 9246]} color="var(--chart-4)" />} />
          <KpiCard label="Active campaigns" icon={Megaphone} value="6" hint="2 paused · 1 throttled" />
          <KpiCard label="Litigators flagged" icon={ShieldAlert} value="2" delta="Review required" deltaTone="negative" />
        </div>
      </div>
    </div>
  );
}

function AlertCard({ tone, title, body }: { tone: "destructive" | "warning" | "info"; title: string; body: string }) {
  const map = {
    destructive: "border-destructive/20 bg-destructive/5",
    warning: "border-warning/20 bg-warning/5",
    info: "border-primary/20 bg-primary/5",
  } as const;
  const dotMap = {
    destructive: "bg-destructive",
    warning: "bg-warning",
    info: "bg-primary",
  } as const;
  return (
    <div className={`rounded-xl border p-4 ${map[tone]}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotMap[tone]}`} />
        <div>
          <div className="text-sm font-semibold text-brand">{title}</div>
          <p className="mt-1 text-xs text-muted-foreground">{body}</p>
        </div>
      </div>
    </div>
  );
}

function LegendDot({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
    </span>
  );
}

function ReplyDot({ c }: { c: "stop" | "interested" | "litigator" | "other" }) {
  const map = {
    stop: "bg-muted-foreground",
    interested: "bg-success",
    litigator: "bg-destructive",
    other: "bg-warning",
  } as const;
  return <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${map[c]}`} />;
}
