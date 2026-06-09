import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert, Filter, Download } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { replies } from "@/products/capacity/lib/mockData";

export const Route = createFileRoute("/apps/capacity/compliance")({
  head: () => ({ meta: [{ title: "Compliance · Alyson" }] }),
  component: CompliancePage,
});

function CompliancePage() {
  const stop = replies.filter((r) => r.classification === "stop").length;
  const interested = replies.filter((r) => r.classification === "interested").length;
  const litigators = replies.filter((r) => r.classification === "litigator").length;
  const other = replies.filter((r) => r.classification === "other").length;

  return (
    <div>
      <PageHeader
        title="Compliance & Reply Triage"
        subtitle="Real-time scrubbing of inbound SMS replies against TCPA, opt-out, and litigator signals."
        action={
          <div className="flex items-center gap-2">
            <button className="cta cta-secondary"><Filter className="h-3.5 w-3.5" /> Filter</button>
            <button className="cta cta-primary"><Download className="h-3.5 w-3.5" /> Export</button>
          </div>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Opt-outs (STOP)" icon={ShieldAlert} value={stop.toString()} hint="Auto-suppressed" />
          <KpiCard label="Interested" icon={ShieldAlert} value={interested.toString()} delta="Route to sales" deltaTone="positive" />
          <KpiCard label="Potential litigators" icon={ShieldAlert} value={litigators.toString()} delta="Review required" deltaTone="negative" />
          <KpiCard label="Other replies" icon={ShieldAlert} value={other.toString()} hint="Manual review" />
        </div>

        <Card className="mt-6">
          <CardHeader
            title="Inbound replies"
            subtitle={`${replies.length} replies classified in the last 24h`}
            right={<StatusPill tone="info">Live scrubbing</StatusPill>}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Phone</th>
                  <th className="px-3 py-2.5 font-medium">Message</th>
                  <th className="px-3 py-2.5 font-medium">Classification</th>
                  <th className="px-3 py-2.5 font-medium">Reason</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-5 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {replies.map((r, i) => (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{r.phone}</td>
                    <td className="px-3 py-3 max-w-[420px] truncate text-foreground">{r.body}</td>
                    <td className="px-3 py-3"><ClassPill c={r.classification} /></td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{r.reason ?? "—"}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{r.date}</td>
                    <td className="px-5 py-3 text-right">
                      <button className="cta cta-secondary">Reclassify</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader title="Classification rules" subtitle="Keyword-based + LLM review for ambiguous replies" />
            <ul className="divide-y divide-border text-sm">
              <RuleRow keyword="STOP, UNSUBSCRIBE, QUIT, CANCEL" tone="neutral" label="Opt-out" />
              <RuleRow keyword="how much, send me the offer, tell me more, interested" tone="success" label="Interested" />
              <RuleRow keyword="sue, lawyer, attorney, TCPA, illegal" tone="destructive" label="Litigator" />
              <RuleRow keyword="not now, maybe later, who is this" tone="warning" label="Other" />
            </ul>
          </Card>

          <Card>
            <CardHeader title="Active alerts" subtitle="Thresholds set per Alyson playbook" />
            <ul className="divide-y divide-border text-sm">
              <AlertRow tone="destructive" title="CCTX00001337 unsubscribe rate 9.51%" body="Above 2.5% threshold — recommend creative rotation." />
              <AlertRow tone="warning" title="Bounce rate 14.32% on Apr 01 drop" body="Above 1% threshold — verify list hygiene before next send." />
              <AlertRow tone="destructive" title="2 litigator replies require manual review" body="Add to global suppression after legal sign-off." />
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ClassPill({ c }: { c: "stop" | "interested" | "litigator" | "other" }) {
  const map = {
    stop: { tone: "neutral" as const, label: "Opt-out" },
    interested: { tone: "success" as const, label: "Interested" },
    litigator: { tone: "destructive" as const, label: "Litigator" },
    other: { tone: "warning" as const, label: "Other" },
  };
  const m = map[c];
  return <StatusPill tone={m.tone}>{m.label}</StatusPill>;
}

function RuleRow({ keyword, label, tone }: { keyword: string; label: string; tone: "neutral" | "success" | "destructive" | "warning" }) {
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-3">
      <div>
        <div className="text-sm font-medium text-foreground">{label}</div>
        <div className="font-mono text-xs text-muted-foreground">{keyword}</div>
      </div>
      <StatusPill tone={tone}>{label}</StatusPill>
    </li>
  );
}

function AlertRow({ tone, title, body }: { tone: "destructive" | "warning"; title: string; body: string }) {
  const dot = tone === "destructive" ? "bg-destructive" : "bg-warning";
  return (
    <li className="flex items-start gap-3 px-5 py-3">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
      <div className="flex-1">
        <div className="text-sm font-medium text-foreground">{title}</div>
        <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
      </div>
    </li>
  );
}
