import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Download, Sparkles, FileText } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import {
  campaigns,
  cplSeries,
  cpmSeries,
  deliveryRateSeries,
  optoutSeries,
  platforms,
  sendsByDay,
} from "@/products/capacity/lib/mockData";
import { DollarSign, TrendingUp } from "lucide-react";
import { generateCapacityReport } from "@/products/capacity/lib/capacityReport.functions";
import { downloadCsv, downloadText, toCsv } from "@/products/capacity/lib/csv";

export const Route = createFileRoute("/apps/capacity/reports")({
  head: () => ({ meta: [{ title: "Reports · Alyson" }] }),
  component: ReportsPage,
});

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function daysAgoISO(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function ReportsPage() {
  const [startDate, setStartDate] = useState(daysAgoISO(13));
  const [endDate, setEndDate] = useState(todayISO());

  const trend = sendsByDay.map((v, i) => ({
    day: `D${i + 1}`,
    sends: v,
    delivery: deliveryRateSeries[i],
    cpm: cpmSeries[i] ?? cpmSeries[cpmSeries.length - 1],
    cpl: cplSeries[i] ?? cplSeries[cplSeries.length - 1],
    unsub: optoutSeries[i] ?? optoutSeries[optoutSeries.length - 1],
  }));

  const totals = useMemo(() => {
    const sends = campaigns.reduce((a, c) => a + c.sends, 0);
    const delivered = campaigns.reduce((a, c) => a + c.delivered, 0);
    const unsubs = campaigns.reduce((a, c) => a + c.unsubs, 0);
    const bounces = campaigns.reduce((a, c) => a + c.bounces, 0);
    const revenue = campaigns.reduce((a, c) => a + c.revenue, 0);
    const cost = campaigns.reduce((a, c) => a + c.cost, 0);
    return { sends, delivered, unsubs, bounces, revenue, cost };
  }, []);

  // Pacing — current month
  const pacing = useMemo(() => {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysElapsed = now.getDate();
    const sendsToDate = sendsByDay.slice(-daysElapsed).reduce((a, v) => a + v, 0);
    const projected = Math.round((sendsToDate / Math.max(1, daysElapsed)) * daysInMonth);
    const target = platforms.reduce((a, p) => a + p.monthlyCap, 0) * 0.85;
    return { sendsToDate, daysElapsed, daysInMonth, projected, target: Math.round(target) };
  }, []);

  const compliance = useMemo(() => {
    const unsubRate = (totals.unsubs / Math.max(1, totals.sends)) * 100;
    const bounceRate = (totals.bounces / Math.max(1, totals.sends)) * 100;
    return {
      unsubRate: Number(unsubRate.toFixed(2)),
      bounceRate: Number(bounceRate.toFixed(2)),
      stopReplies: 14,
      litigators: 2,
    };
  }, [totals]);

  const capacityChart = platforms.map((p) => ({
    name: p.name,
    used: p.monthlyUsed,
    available: Math.max(0, p.monthlyCap - p.monthlyUsed),
  }));

  const pacingChart = sendsByDay.map((v, i) => ({
    day: `D${i + 1}`,
    actual: v,
    target: Math.round(pacing.target / pacing.daysInMonth),
  }));

  const generate = useServerFn(generateCapacityReport);
  const reportMut = useMutation({
    mutationFn: () =>
      generate({
        data: {
          startDate,
          endDate,
          platforms: platforms.map((p) => ({
            name: p.name,
            dailyUsed: p.dailyUsed,
            dailyCap: p.dailyCap,
            monthlyUsed: p.monthlyUsed,
            monthlyCap: p.monthlyCap,
            status: p.status,
            cpm: p.cpm,
          })),
          totals,
          pacing,
          compliance,
        },
      }),
  });

  function exportCsv() {
    const rows = [
      { metric: "Period", value: `${startDate} to ${endDate}` },
      { metric: "Total sends", value: totals.sends },
      { metric: "Delivered", value: totals.delivered },
      { metric: "Unsubscribes", value: totals.unsubs },
      { metric: "Bounces", value: totals.bounces },
      { metric: "Revenue", value: totals.revenue.toFixed(2) },
      { metric: "Spend", value: totals.cost.toFixed(2) },
      { metric: "Unsub rate %", value: compliance.unsubRate },
      { metric: "Bounce rate %", value: compliance.bounceRate },
      { metric: "Sends to date", value: pacing.sendsToDate },
      { metric: "Projected month-end", value: pacing.projected },
      { metric: "Monthly target", value: pacing.target },
      ...platforms.map((p) => ({
        metric: `${p.name} util`,
        value: `${p.monthlyUsed}/${p.monthlyCap}`,
      })),
    ];
    downloadCsv(`capacity-report-${endDate}.csv`, toCsv(rows));
  }

  function exportNarrative() {
    const md = `# Alyson Capacity Report\n\nPeriod: ${startDate} to ${endDate}\n\n${reportMut.data?.narrative ?? "No narrative generated yet."}\n`;
    downloadText(`capacity-report-${endDate}.md`, md, "text/markdown;charset=utf-8");
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Date-bounded performance reports with AI-generated capacity outlook."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border border-border bg-card px-2 py-1 text-xs"
            />
            <span className="text-xs text-muted-foreground">→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border border-border bg-card px-2 py-1 text-xs"
            />
            <button className="cta cta-secondary" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              className="cta cta-primary"
              onClick={() => reportMut.mutate()}
              disabled={reportMut.isPending}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {reportMut.isPending ? "Generating…" : "Generate AI report"}
            </button>
          </div>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Revenue" icon={DollarSign} value={`$${totals.revenue.toLocaleString()}`} delta="+18.2%" deltaTone="positive" />
          <KpiCard label="Spend" icon={DollarSign} value={`$${totals.cost.toLocaleString()}`} delta="+2.1%" deltaTone="neutral" />
          <KpiCard label="ROAS" icon={TrendingUp} value={`${((totals.revenue / totals.cost) * 100).toFixed(0)}%`} delta="+218%" deltaTone="positive" />
          <KpiCard label="Avg CPL" icon={DollarSign} value="$1.18" delta="-9.1%" deltaTone="positive" />
        </div>

        {(reportMut.data || reportMut.isPending) && (
          <Card className="mt-6 border-primary/30">
            <CardHeader
              title="AI capacity report"
              subtitle={`${startDate} → ${endDate} · platform status, pacing, compliance outlook`}
              right={
                reportMut.data?.narrative ? (
                  <button className="cta cta-secondary" onClick={exportNarrative}>
                    <FileText className="h-3.5 w-3.5" /> Download .md
                  </button>
                ) : null
              }
            />
            <div className="px-5 py-4">
              {reportMut.isPending && (
                <p className="text-sm text-muted-foreground">Analyzing platforms, pacing, and compliance signals…</p>
              )}
              {reportMut.data?.narrative && (
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
                  {reportMut.data.narrative}
                </pre>
              )}
              {reportMut.data?.error && (
                <p className="mt-3 text-xs text-destructive">Error: {reportMut.data.error}</p>
              )}
            </div>
          </Card>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader title="Capacity used vs available" subtitle="By platform · monthly" />
            <div className="h-64 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capacityChart}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="used" stackId="a" fill="var(--primary)" name="Used" />
                  <Bar dataKey="available" stackId="a" fill="var(--chart-2)" name="Available" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Pacing — actual vs daily target" subtitle={`Projecting ${pacing.projected.toLocaleString()} of ${pacing.target.toLocaleString()}`} />
            <div className="h-64 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pacingChart}>
                  <defs>
                    <linearGradient id="pacingFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="actual" stroke="var(--primary)" fill="url(#pacingFill)" name="Actual sends" />
                  <Line type="monotone" dataKey="target" stroke="var(--chart-3)" strokeDasharray="4 4" dot={false} name="Daily target" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Delivery rate trend" subtitle="14-day" />
            <div className="h-64 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="dr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} unit="%" domain={[80, 100]} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Area type="monotone" dataKey="delivery" stroke="var(--chart-2)" strokeWidth={2} fill="url(#dr)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Compliance trend — unsub %" subtitle="Threshold 2.5%" />
            <div className="h-64 px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                  <Line type="monotone" dataKey="unsub" stroke="var(--destructive)" strokeWidth={2} dot={false} name="Unsub %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader title="Campaign roll-up" subtitle="Aggregated metrics for the reporting window" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Campaign</th>
                  <th className="px-3 py-2.5 text-right font-medium">Sends</th>
                  <th className="px-3 py-2.5 text-right font-medium">Leads</th>
                  <th className="px-3 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-3 py-2.5 text-right font-medium">Spend</th>
                  <th className="px-5 py-2.5 text-right font-medium">ROAS</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-3 font-medium text-foreground">{c.name}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{c.sends.toLocaleString()}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{c.leads}</td>
                    <td className="px-3 py-3 text-right tabular-nums">${c.revenue.toLocaleString()}</td>
                    <td className="px-3 py-3 text-right tabular-nums">${c.cost.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right tabular-nums font-medium text-success">
                      {((c.revenue / c.cost) * 100).toFixed(0)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
