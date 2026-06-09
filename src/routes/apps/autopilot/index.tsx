import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { KpiCard } from "@/products/autopilot/components/kpi-card";
import { Badge } from "@/components/ui/badge";
import {
  Send, CheckCircle2, MousePointerClick, Users, DollarSign, TrendingUp, AlertTriangle,
  Calendar, Target, Activity, Megaphone, ListOrdered, PlusCircle,
} from "lucide-react";
import { campaigns, statusTone } from "@/products/autopilot/lib/mock-data";
import { fmtMoney, fmtNum, fmtPct } from "@/products/autopilot/lib/format";

export const Route = createFileRoute("/apps/autopilot/")({
  head: () => ({
    meta: [
      { title: "Dashboard — SMS Auto-Pilot" },
      { name: "description", content: "Executive view of active SMS campaigns, sequences, and Klaviyo performance." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const upcoming = campaigns.filter((c) => c.status === "Scheduled" || c.status === "Ready to Schedule").slice(0, 5);
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Real-time signal across 7 active campaigns and 24,180 audience members processed this month."
        action={
          <>
            <a href="/reports" className="inline-flex items-center h-8 px-3 rounded-md border border-border bg-card text-foreground hover:bg-muted text-xs font-bold no-underline">View reports</a>
            <a href="/campaigns/new" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#2C65E6] bg-[#2C65E6] text-white hover:bg-[#4174E8] text-xs font-bold no-underline">
              <PlusCircle className="h-3.5 w-3.5 shrink-0" />New campaign
            </a>
          </>
        }
      />
      <div className="px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Active campaigns" value="7" delta="+2 this week" icon={Megaphone} sparkline={[3,4,4,5,6,7,7]} />
        <KpiCard label="Scheduled sends" value="3" delta="next in 4h 12m" deltaTone="muted" icon={Calendar} sparkline={[1,2,2,3,3,3,3]} />
        <KpiCard label="Active sequences" value="2" delta="1 resting" deltaTone="muted" icon={ListOrdered} sparkline={[1,1,2,2,2,2,2]} />
        <KpiCard label="Audience this month" value="24.18K" delta="+8.4%" icon={Users} sparkline={[12,14,16,18,19,22,24]} />
      </div>
      <div className="px-6 mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Leads generated" value="612" delta="+1.8%" icon={Target} sparkline={[210,290,360,420,480,540,612]} />
        <KpiCard label="Revenue" value={fmtMoney(64890)} delta="+12.4%" icon={DollarSign} sparkline={[20,28,34,42,50,58,65]} />
        <KpiCard label="Cost" value={fmtMoney(2324)} delta="-3.1%" deltaTone="success" icon={Activity} sparkline={[820,710,640,580,520,490,412]} />
        <KpiCard label="ROAS" value="27.9×" delta="+1.4×" icon={TrendingUp} sparkline={[14,16,19,22,24,26,28]} />
      </div>
      <div className="px-6 mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Delivery rate" value={fmtPct(95.4)} delta="+0.2pp" icon={CheckCircle2} sparkline={[93,94,94,95,95,95,95]} />
        <KpiCard label="Click rate" value={fmtPct(13.2)} delta="+0.5pp" icon={MousePointerClick} sparkline={[10,11,11,12,12,13,13]} />
        <KpiCard label="Unsubscribe rate" value={fmtPct(0.71)} delta="-0.04pp" deltaTone="success" icon={Send} sparkline={[1.1,1,0.9,0.85,0.8,0.75,0.71]} />
        <KpiCard label="Compliance risk" value="Low" delta="0 active alerts" deltaTone="muted" icon={AlertTriangle} sparkline={[2,1,1,1,0,0,0]} />
      </div>

      <div className="px-6 pb-10 mt-6 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-3">
        <section className="rounded-xl border border-border bg-card">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">Upcoming scheduled sends</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Next sends queued in Klaviyo, sorted by scheduled time.</p>
            </div>
            <a href="/campaigns" className="inline-flex items-center h-8 px-3 rounded-md border border-border bg-card text-foreground hover:bg-muted text-xs font-bold no-underline">View all</a>
          </div>
          <div className="divide-y divide-border">
            {upcoming.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-muted-foreground">No sends queued.</div>
            )}
            {upcoming.map((c) => (
              <Link key={c.id} to="/apps/autopilot/campaigns/$id" params={{ id: c.id }} className="flex items-center justify-between px-5 py-3 hover:bg-muted/50 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{c.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">{c.dropId} · Send {c.sendNumber}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-xs text-muted-foreground tabular-nums">{c.scheduledAt}</div>
                  <div className="text-xs tabular-nums">{fmtNum(c.totalSendable)}</div>
                  <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <aside className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Klaviyo</div>
              <Badge tone="success">Connected</Badge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Sends 7d</div>
                <div className="text-2xl font-semibold tabular-nums">14.2K</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Delivery</div>
                <div className="text-2xl font-semibold tabular-nums">95.4%</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">CTR</div>
                <div className="text-2xl font-semibold tabular-nums">13.2%</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Unsub</div>
                <div className="text-2xl font-semibold tabular-nums">0.71%</div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Sinch</div>
              <Badge tone="neutral">Not connected</Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-2">Future SMS platform — placeholder for multi-platform routing.</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Other SMS platform</div>
              <Badge tone="neutral">Not connected</Badge>
            </div>
            <div className="text-xs text-muted-foreground mt-2">Reserved for future provider expansion.</div>
          </div>
          <div className="rounded-xl border border-warning/20 bg-warning/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-warning"><AlertTriangle className="h-4 w-4" />Compliance</div>
            <p className="text-xs text-foreground mt-1">No active compliance risk alerts. Last scan 12m ago across 24,180 numbers.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
