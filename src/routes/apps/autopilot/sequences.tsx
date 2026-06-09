import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Badge } from "@/components/ui/badge";
import { sequences } from "@/products/autopilot/lib/mock-data";
import { fmtNum } from "@/products/autopilot/lib/format";

export const Route = createFileRoute("/apps/autopilot/sequences")({
  head: () => ({
    meta: [
      { title: "Sequences — SMS Auto-Pilot" },
      { name: "description", content: "Every sequence has 4 sends, 7 days apart, with 1-month rest after Send 4." },
    ],
  }),
  component: SequencesList,
});

function SequencesList() {
  return (
    <>
      <PageHeader
        title="Sequences"
        subtitle={`${sequences.length} sequences · 4 sends each, 7 days apart, with a 1-month rest after Send 4.`}
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {sequences.map((s) => {
          const sent = s.sends.filter((x) => x.status === "Sent" || x.status === "Completed").length;
          return (
            <Link key={s.id} to="/apps/autopilot/sequences/$id" params={{ id: s.id }} className="rounded-xl border border-border bg-card p-5 hover:bg-muted/30 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-semibold">{s.name}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-mono">{s.id}</div>
                </div>
                <Badge tone={s.status === "Active" ? "primary" : s.status === "Resting" ? "warning" : "success"}>{s.status}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {s.sends.map((sd) => (
                  <div key={sd.number} className="rounded-md border border-border p-2 text-center">
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Send {sd.number}</div>
                    <div className="text-sm font-semibold mt-1 tabular-nums">{fmtNum(sd.remaining)}</div>
                    <div className="text-[10px] text-muted-foreground">{sd.status}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-xs text-muted-foreground flex items-center justify-between">
                <span>{sent} / 4 sends complete</span>
                {s.restUntil && <span>Rest until {s.restUntil}</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
