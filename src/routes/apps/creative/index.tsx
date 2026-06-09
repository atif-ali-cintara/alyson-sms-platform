import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/products/creative/components/kpi-card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, ScatterChart, Scatter, ZAxis, Cell, Legend,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Sparkles, AlertTriangle, TrendingUp, ShieldCheck } from "lucide-react";
import {
  CREATIVES, DROPS, getCreativeStats,
  fmtMoney, fmtPct, fmtRpm, PLATFORMS, ACCOUNTS,
} from "@/products/creative/lib/mock-data";
import { getEmailStats, getGoogleAdsStats } from "@/products/creative/lib/multichannel";
import { MessageSquare, Mail, Search as SearchIcon } from "lucide-react";

export const Route = createFileRoute("/apps/creative/")({
  head: () => ({ meta: [{ title: "Executive Dashboard · Multi-Channel Creative" }] }),
  component: Dashboard,
});

function Dashboard() {
  const [platform, setPlatform] = useState<string>("all");
  const [account, setAccount] = useState<string>("all");

  const stats = useMemo(() => getCreativeStats(), []);

  // Creative-centric KPIs
  const kpi = useMemo(() => {
    const scored = stats.filter((s) => s.compositeScore != null);
    const active = CREATIVES.filter((c) => c.status === "Active").length;
    const scaled = stats.filter((s) => s.recommendation === "Scale").length;
    const retire = stats.filter((s) => s.recommendation === "Retire" || s.recommendation === "Suspend Immediately").length;
    const test = stats.filter((s) => s.recommendation === "Test More").length;
    const compliantPct = stats.length
      ? stats.filter((s) => s.complianceRisk === "Low Risk").length / stats.length
      : 0;
    const billingRisk = CREATIVES.filter((c) => c.smsBillingRisk !== "1X Safe").length;
    const avgComposite = scored.length
      ? scored.reduce((a, b) => a + (b.compositeScore ?? 0), 0) / scored.length
      : 0;
    const avgRpm = scored.length
      ? scored.reduce((a, b) => a + (b.rpm ?? 0), 0) / scored.length
      : 0;
    const avgTcpa = stats.length
      ? stats.reduce((a, b) => a + b.compliance.score, 0) / stats.length
      : 0;
    return { active, scaled, retire, test, compliantPct, billingRisk, avgComposite, avgRpm, avgTcpa };
  }, [stats]);

  // RPM by Send Stage
  const rpmByStage = useMemo(() => {
    const stages = [1, 2, 3, 4].map((stage) => {
      const xs = stats.filter((s) => s.creative.sendStage === stage && s.rpm != null);
      const totalRev = xs.reduce((a, b) => a + b.revenue, 0);
      const totalDel = xs.reduce((a, b) => a + b.delivered, 0);
      return {
        stage: `Send #${stage}`,
        rpm: totalDel ? (totalRev / totalDel) * 1000 : 0,
        count: xs.length,
      };
    });
    return stages;
  }, [stats]);

  // RPM by Offer Type
  const rpmByOffer = useMemo(() => {
    const map = new Map<string, { rev: number; del: number; n: number }>();
    for (const s of stats) {
      const cur = map.get(s.creative.offerType) ?? { rev: 0, del: 0, n: 0 };
      cur.rev += s.revenue;
      cur.del += s.delivered;
      cur.n += 1;
      map.set(s.creative.offerType, cur);
    }
    return Array.from(map.entries()).map(([offer, v]) => ({
      offer,
      rpm: v.del ? (v.rev / v.del) * 1000 : 0,
    })).sort((a, b) => b.rpm - a.rpm);
  }, [stats]);

  // Compliance risk distribution
  const complianceBreakdown = useMemo(() => {
    const buckets = ["Low Risk", "Medium Risk", "High Risk", "Critical"] as const;
    return buckets.map((b) => ({
      level: b,
      count: stats.filter((s) => s.complianceRisk === b).length,
    }));
  }, [stats]);

  // Composite score distribution
  const compositeDist = useMemo(() => {
    const bins = [
      { range: "0–20", min: 0, max: 20 },
      { range: "20–40", min: 20, max: 40 },
      { range: "40–60", min: 40, max: 60 },
      { range: "60–80", min: 60, max: 80 },
      { range: "80–100", min: 80, max: 101 },
    ];
    return bins.map((b) => ({
      range: b.range,
      count: stats.filter((s) => s.compositeScore != null && s.compositeScore >= b.min && s.compositeScore < b.max).length,
    }));
  }, [stats]);

  // RPM vs TCPA Compliance scatter (creative quadrant)
  const scatter = useMemo(() => {
    return stats
      .filter((s) => s.rpm != null && s.delivered >= 1000)
      .map((s) => ({
        rpm: s.rpm!,
        tcpa: s.compliance.score,
        delivered: s.delivered,
        rec: s.recommendation,
        id: s.creative.id,
      }));
  }, [stats]);

  const recColor: Record<string, string> = {
    Scale: "var(--success)",
    "Strong but Risky": "var(--warning)",
    "Suspend Immediately": "var(--destructive)",
    Retire: "var(--destructive)",
    "Test More": "var(--info)",
  };

  const topByComposite = [...stats]
    .filter((s) => s.compositeScore != null)
    .sort((a, b) => (b.compositeScore ?? 0) - (a.compositeScore ?? 0))
    .slice(0, 6);
  const topByRpm = [...stats]
    .filter((s) => s.rpm != null && s.delivered >= 1000)
    .sort((a, b) => (b.rpm ?? 0) - (a.rpm ?? 0))
    .slice(0, 6);
  const topRisky = [...stats]
    .filter((s) => s.complianceRisk !== "Low Risk")
    .sort((a, b) => b.compliance.findings.length - a.compliance.findings.length)
    .slice(0, 6);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Executive Dashboard</h1>
          <p className="text-sm text-muted-foreground">Creative health, performance, and compliance across all sends.</p>
        </div>
        <div className="flex gap-2">
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Platform" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={account} onValueChange={setAccount}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Account" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              {ACCOUNTS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <UnifiedChannelOverview />



      {/* Creative-centric KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Active Creatives" value={String(kpi.active)} hint={`${CREATIVES.length} total in library`} />
        <KpiCard label="Avg Creative RPM" value={fmtRpm(kpi.avgRpm)} tone="info" hint="Across scored creatives" />
        <KpiCard label="Avg Composite" value={kpi.avgComposite.toFixed(0)} tone="default" hint="Performance + compliance" />
        <KpiCard label="Avg TCPA Score" value={`${kpi.avgTcpa.toFixed(0)}/100`} tone="success" hint="Compliance health" />
        <KpiCard label="Scale-Ready" value={String(kpi.scaled)} tone="success" hint={`${kpi.test} in test pool`} />
        <KpiCard label="Retire / Suspend" value={String(kpi.retire)} tone="danger" hint={`${kpi.billingRisk} have 2X billing risk`} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">AI Analyst Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2"><TrendingUp className="h-4 w-4 mt-0.5 text-[color:var(--success)]" /> {kpi.scaled} creatives qualify as scale-ready (high RPM, compliant, acceptable unsub).</li>
            <li className="flex gap-2"><ShieldCheck className="h-4 w-4 mt-0.5 text-[color:var(--info)]" /> {Math.round(kpi.compliantPct * 100)}% of creatives pass TCPA / CTIA checks with no major findings.</li>
            <li className="flex gap-2"><AlertTriangle className="h-4 w-4 mt-0.5 text-[color:var(--warning)]" /> {kpi.billingRisk} creatives exceed the 155-char safe limit — review to avoid 2X SMS billing.</li>
            <li className="flex gap-2"><AlertTriangle className="h-4 w-4 mt-0.5 text-destructive" /> {kpi.retire} creatives flagged for retirement or immediate suspension due to compliance or unsub spikes.</li>
          </ul>
        </CardContent>
      </Card>

      {/* Creative-based charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">RPM by send stage</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <BarChart data={rpmByStage}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }}
                  formatter={(v: number) => fmtRpm(v)}
                />
                <Bar dataKey="rpm" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">RPM by offer type</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <BarChart data={rpmByOffer}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="offer" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }}
                  formatter={(v: number) => fmtRpm(v)}
                />
                <Bar dataKey="rpm" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Composite score distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <BarChart data={compositeDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} />
                <Bar dataKey="count" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Compliance risk breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <BarChart data={complianceBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="level" tick={{ fontSize: 11 }} width={90} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {complianceBreakdown.map((r) => (
                    <Cell
                      key={r.level}
                      fill={
                        r.level === "Low Risk" ? "var(--success)"
                        : r.level === "Medium Risk" ? "var(--warning)"
                        : "var(--destructive)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Creative quadrant — RPM vs TCPA compliance</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 10, right: 24, bottom: 24, left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" dataKey="tcpa" name="TCPA Score" domain={[0, 100]} tick={{ fontSize: 11 }} label={{ value: "TCPA score", position: "insideBottom", offset: -8, fontSize: 11 }} />
                <YAxis type="number" dataKey="rpm" name="RPM" tick={{ fontSize: 11 }} label={{ value: "RPM ($)", angle: -90, position: "insideLeft", fontSize: 11 }} />
                <ZAxis type="number" dataKey="delivered" range={[30, 260]} name="Delivered" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)" }}
                  formatter={(v: number, n: string) => n === "RPM" ? fmtRpm(v) : v}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {["Scale", "Strong but Risky", "Test More", "Retire", "Suspend Immediately"].map((rec) => (
                  <Scatter
                    key={rec}
                    name={rec}
                    data={scatter.filter((p) => p.rec === rec)}
                    fill={recColor[rec] ?? "var(--muted-foreground)"}
                  />
                ))}
                <Scatter
                  name="Other"
                  data={scatter.filter((p) => !(p.rec in recColor))}
                  fill="var(--muted-foreground)"
                />
              </ScatterChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top creatives tables — unchanged */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Top creatives by composite</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {topByComposite.map((s) => (
                <li key={s.creative.id} className="flex justify-between gap-2">
                  <span className="truncate">{s.creative.text.slice(0, 50)}…</span>
                  <Badge variant="outline">{s.compositeScore?.toFixed(0)}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Top creatives by RPM</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {topByRpm.map((s) => (
                <li key={s.creative.id} className="flex justify-between gap-2">
                  <span className="truncate">{s.creative.text.slice(0, 50)}…</span>
                  <Badge variant="outline">{fmtRpm(s.rpm)}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Top compliance risks</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {topRisky.map((s) => (
                <li key={s.creative.id} className="flex justify-between gap-2">
                  <span className="truncate">{s.creative.text.slice(0, 50)}…</span>
                  <Badge variant="outline" className="text-destructive border-destructive/40">{s.complianceRisk}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="text-xs text-muted-foreground">
        Seeded with {CREATIVES.length} creatives across {DROPS.length} drops. Composite blends RPM, lead %, GA CTR, delivery, unsub penalty, billing risk, and TCPA score.
      </div>
    </div>
  );
}

function UnifiedChannelOverview() {
  const sms = getCreativeStats();
  const email = getEmailStats();
  const gads = getGoogleAdsStats();

  const smsActive = sms.filter((s) => s.creative.status === "Active").length;
  const smsRpm = sms.length ? sms.reduce((a, b) => a + (b.rpm ?? 0), 0) / sms.length : 0;
  const smsCritical = sms.filter((s) => s.complianceRisk === "Critical" || s.complianceRisk === "High Risk").length;

  const emailActive = email.filter((s) => s.creative.status === "Active").length;
  const emailOpen = email.length ? email.reduce((a, b) => a + b.openRate, 0) / email.length : 0;
  const emailCritical = email.filter((s) => s.compliance.riskLevel === "Critical" || s.compliance.riskLevel === "High Risk").length;

  const gadsActive = gads.filter((s) => s.creative.status === "Active").length;
  const gadsCtr = gads.length ? gads.reduce((a, b) => a + b.ctr, 0) / gads.length : 0;
  const gadsCritical = gads.filter((s) => s.compliance.riskLevel === "Critical" || s.compliance.riskLevel === "High Risk" || s.creative.status === "Disapproved").length;

  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Channel overview</CardTitle></CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <ChannelCard
          icon={<MessageSquare className="h-4 w-4 text-primary" />}
          label="SMS"
          active={smsActive}
          total={sms.length}
          primary={`Avg RPM ${fmtRpm(smsRpm)}`}
          critical={smsCritical}
        />
        <ChannelCard
          icon={<Mail className="h-4 w-4 text-primary" />}
          label="Email"
          active={emailActive}
          total={email.length}
          primary={`Avg open ${fmtPct(emailOpen)}`}
          critical={emailCritical}
        />
        <ChannelCard
          icon={<SearchIcon className="h-4 w-4 text-primary" />}
          label="Google Ads"
          active={gadsActive}
          total={gads.length}
          primary={`Avg CTR ${fmtPct(gadsCtr)}`}
          critical={gadsCritical}
        />
      </CardContent>
    </Card>
  );
}

function ChannelCard({ icon, label, active, total, primary, critical }: {
  icon: React.ReactNode; label: string; active: number; total: number; primary: string; critical: number;
}) {
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium">{icon}{label}</div>
        <Badge variant="outline">{active}/{total} active</Badge>
      </div>
      <div className="text-sm">{primary}</div>
      <div className="text-xs">
        {critical > 0 ? (
          <span className="text-destructive">{critical} high-risk creatives</span>
        ) : (
          <span className="text-[color:var(--success)]">No high-risk creatives</span>
        )}
      </div>
    </div>
  );
}

