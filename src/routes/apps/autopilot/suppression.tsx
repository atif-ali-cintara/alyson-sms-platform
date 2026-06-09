import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { Badge } from "@/components/ui/badge";
import { suppression } from "@/products/autopilot/lib/mock-data";
import { Download } from "lucide-react";

export const Route = createFileRoute("/apps/autopilot/suppression")({
  head: () => ({ meta: [{ title: "Suppression list — SMS Auto-Pilot" }, { name: "description", content: "Global suppression list across blacklist, unsubscribes, leads, invalid phones, bounces, and manual entries." }] }),
  component: SuppressionPage,
});

function SuppressionPage() {
  return (
    <>
      <PageHeader
        title="Suppression list"
        subtitle={`${suppression.length} suppressed phones across 6 reasons · global, applied to every future send.`}
        action={<NotConnectedButton variant="cta-secondary" integration="CSV export"><Download />Export CSV</NotConnectedButton>}
      />
      <div className="px-6 pb-10">
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 h-10 font-medium">Phone</th>
                <th className="text-left px-4 font-medium">Reason</th>
                <th className="text-left px-4 font-medium">Source</th>
                <th className="text-left px-4 font-medium">Status</th>
                <th className="text-left px-4 font-medium">Drop</th>
                <th className="text-left px-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {suppression.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-4 h-12 font-mono text-xs">{r.phone}</td>
                  <td className="px-4"><Badge tone={r.reason === "converted_lead" ? "success" : "warning"}>{r.reason}</Badge></td>
                  <td className="px-4 text-muted-foreground">{r.source}</td>
                  <td className="px-4"><Badge tone="primary">{r.status}</Badge></td>
                  <td className="px-4 font-mono text-xs text-muted-foreground">{r.drop}</td>
                  <td className="px-4 text-muted-foreground tabular-nums">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
