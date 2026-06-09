import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Badge } from "@/components/ui/badge";
import { roadmap } from "@/products/autopilot/lib/mock-data";
import { Compass } from "lucide-react";

export const Route = createFileRoute("/apps/autopilot/roadmap")({
  head: () => ({ meta: [{ title: "Roadmap — SMS Auto-Pilot" }, { name: "description", content: "Features intentionally left for V2: Athena, Sinch, replies inbox, intelligent routing, and more." }] }),
  component: RoadmapPage,
});

function RoadmapPage() {
  return (
    <>
      <PageHeader
        title="Future features / roadmap"
        subtitle={`${roadmap.length} capabilities reserved for V2 — V1 ships the campaign automation core.`}
      />
      <div className="px-6 pb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {roadmap.map((r) => (
          <div key={r} className="rounded-xl border border-border bg-card p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0"><Compass className="h-4 w-4" /></div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">{r}</div>
              <div className="mt-1.5"><Badge tone="neutral">Planned</Badge></div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
