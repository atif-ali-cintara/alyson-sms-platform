import { createFileRoute } from "@tanstack/react-router";
import { Server, Pause, Play, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { platforms } from "@/products/capacity/lib/mockData";

export const Route = createFileRoute("/apps/capacity/capacity")({
  head: () => ({ meta: [{ title: "Capacity · Alyson" }] }),
  component: CapacityPage,
});

function CapacityPage() {
  const totalDailyCap = platforms.reduce((a, p) => a + p.dailyCap, 0);
  const totalDailyUsed = platforms.reduce((a, p) => a + p.dailyUsed, 0);
  const totalMonthlyCap = platforms.reduce((a, p) => a + p.monthlyCap, 0);
  const totalMonthlyUsed = platforms.reduce((a, p) => a + p.monthlyUsed, 0);

  return (
    <div>
      <PageHeader
        title="Platform Capacity"
        subtitle="Daily and monthly credit utilization across every connected SMS platform."
        action={
          <div className="flex items-center gap-2">
            <button className="cta cta-secondary">Today</button>
            <button className="cta cta-primary">Rebalance pacing</button>
          </div>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <SummaryCard
            label="Daily credits used"
            used={totalDailyUsed}
            cap={totalDailyCap}
            tone="info"
          />
          <SummaryCard
            label="Monthly credits used"
            used={totalMonthlyUsed}
            cap={totalMonthlyCap}
            tone="warning"
          />
        </div>

        <Card className="mt-6">
          <CardHeader title="Platforms" subtitle="Pause idle or throttle hot platforms" />
          <ul className="divide-y divide-border">
            {platforms.map((p) => {
              const dailyPct = (p.dailyUsed / p.dailyCap) * 100;
              const monthlyPct = (p.monthlyUsed / p.monthlyCap) * 100;
              return (
                <li key={p.id} className="grid grid-cols-12 items-center gap-4 px-5 py-4">
                  <div className="col-span-3 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Server className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-foreground">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/70">Carrier:</span> {p.carrier} · CPM ${p.cpm.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="col-span-3">
                    <Bar pct={dailyPct} tone={dailyPct > 90 ? "destructive" : dailyPct < 40 ? "warning" : "info"} />
                    <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>Daily {p.dailyUsed.toLocaleString()} / {p.dailyCap.toLocaleString()}</span>
                      <span>{dailyPct.toFixed(0)}%</span>
                    </div>
                  </div>

                  <div className="col-span-3">
                    <Bar pct={monthlyPct} tone={monthlyPct > 90 ? "destructive" : "info"} />
                    <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>Month {p.monthlyUsed.toLocaleString()} / {p.monthlyCap.toLocaleString()}</span>
                      <span>{monthlyPct.toFixed(0)}%</span>
                    </div>
                  </div>

                  <div className="col-span-2">
                    <PlatformStatus status={p.status} />
                  </div>

                  <div className="col-span-1 flex justify-end gap-2">
                    <button className="cta cta-secondary">
                      {p.status === "idle" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="mt-6">
          <CardHeader title="Today's recommendations" subtitle="Auto-generated from utilization + performance" />
          <ul className="divide-y divide-border text-sm">
            <Rec tone="destructive" title="Attentive at 96% monthly cap" body="Move tomorrow's CCTX00001408 drop to Twilio Direct (240k credits free)." />
            <Rec tone="warning" title="Postscript idle at 28% utilization" body="Activate the Reactivation segment on Postscript to absorb 8k unused daily credits." />
            <Rec tone="info" title="Klaviyo pacing optimal" body="Hold current send window; CPM trending down 1.8% week-over-week." />
          </ul>
        </Card>
      </div>
    </div>
  );
}

function SummaryCard({ label, used, cap, tone }: { label: string; used: number; cap: number; tone: "info" | "warning" }) {
  const pct = (used / cap) * 100;
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 flex items-baseline gap-3">
        <span className="text-2xl font-semibold tabular-nums">{used.toLocaleString()}</span>
        <span className="text-sm text-muted-foreground tabular-nums">/ {cap.toLocaleString()}</span>
        <StatusPill tone={tone}>{pct.toFixed(0)}% used</StatusPill>
      </div>
      <div className="mt-3"><Bar pct={pct} tone={tone} /></div>
    </div>
  );
}

function Bar({ pct, tone }: { pct: number; tone: "info" | "warning" | "destructive" }) {
  const color = tone === "destructive" ? "var(--destructive)" : tone === "warning" ? "var(--warning)" : "var(--primary)";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
    </div>
  );
}

function PlatformStatus({ status }: { status: "healthy" | "idle" | "over" }) {
  if (status === "healthy") return <StatusPill tone="success">Healthy</StatusPill>;
  if (status === "idle") return <StatusPill tone="warning">Idle</StatusPill>;
  return <StatusPill tone="destructive">Over capacity</StatusPill>;
}

function Rec({ tone, title, body }: { tone: "destructive" | "warning" | "info"; title: string; body: string }) {
  const dot = { destructive: "bg-destructive", warning: "bg-warning", info: "bg-primary" }[tone];
  return (
    <li className="flex items-start gap-3 px-5 py-3">
      <AlertTriangle className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          <span className="font-medium text-foreground">{title}</span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
      </div>
      <button className="cta cta-secondary">Apply</button>
    </li>
  );
}
