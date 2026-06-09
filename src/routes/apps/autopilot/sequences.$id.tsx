import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sequences } from "@/products/autopilot/lib/mock-data";
import { fmtNum } from "@/products/autopilot/lib/format";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/products/autopilot/lib/utils";

export const Route = createFileRoute("/apps/autopilot/sequences/$id")({
  head: ({ params }) => ({
    meta: [{ title: `${params.id} — Sequence · SMS Auto-Pilot` }, { name: "description", content: "Sequence detail with per-send drop ID, audience progression, and rest period." }],
  }),
  component: SeqDetail,
  loader: ({ params }) => {
    const s = sequences.find((x) => x.id === params.id);
    if (!s) throw notFound();
    return s;
  },
  notFoundComponent: () => <div className="p-6">Sequence not found.</div>,
});

function SeqDetail() {
  const s = Route.useLoaderData() as (typeof sequences)[number];
  return (
    <>
      <PageHeader
        title={s.name}
        subtitle={`${s.source} · ${s.campaign} · ${s.medium} — 4 sends, 7 days apart`}
        action={<Link to="/apps/autopilot/sequences" className={cn(buttonVariants({ variant: "cta-secondary" }), "inline-flex no-underline")}><ArrowLeft />Back</Link>}
        meta={<Badge tone={s.status === "Active" ? "primary" : s.status === "Resting" ? "warning" : "success"}>{s.status}</Badge>}
      />
      <div className="px-6 pb-10 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {s.sends.map((sd) => (
            <div key={sd.number} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Send {sd.number}</div>
                <Badge tone={sd.status === "Sent" || sd.status === "Completed" ? "success" : sd.status === "Scheduled" ? "primary" : "neutral"}>{sd.status}</Badge>
              </div>
              <div className="text-xs font-mono text-muted-foreground mt-1">{sd.dropId}</div>
              <div className="mt-3 text-2xl font-semibold tabular-nums">{fmtNum(sd.remaining)}</div>
              <div className="text-xs text-muted-foreground">audience remaining</div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><div className="text-muted-foreground">Scheduled</div><div className="tabular-nums">{sd.scheduledAt}</div></div>
                <div><div className="text-muted-foreground">Leads removed</div><div className="tabular-nums">{sd.leadsRemoved}</div></div>
              </div>
            </div>
          ))}
        </div>
        {s.restUntil && (
          <div className="rounded-xl border border-warning/20 bg-warning/10 p-4 text-sm">
            <div className="font-semibold text-warning">Resting</div>
            <p className="text-foreground mt-1">Sequence completed all 4 sends. Eligible-again date: <span className="tabular-nums font-medium">{s.restUntil}</span>. After rest, a new sequence can start from Send 1 with the same source / campaign / medium.</p>
          </div>
        )}
      </div>
    </>
  );
}
