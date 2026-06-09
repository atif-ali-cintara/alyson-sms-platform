import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScoreBadge, StatusBadge } from "@/products/compliance/components/score-badge";
import { vendorReadiness, vendors, companies } from "@/products/compliance/lib/mock-data";
import { Check, X, Sparkles, Download } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/vendors")({
  head: () => ({ meta: [{ title: "Vendor Readiness — Alyson Compliance" }] }),
  component: VendorPage,
});

function VendorPage() {
  return (
    <div>
      <PageHeader title="Vendor Readiness" description="Per-vendor checklists, approval likelihood, and vendor packet generation." />
      <div className="space-y-4 p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {vendors.map((v) => {
            const linked = vendorReadiness.filter((x) => x.vendorId === v.id);
            const avg = linked.length ? Math.round(linked.reduce((a, x) => a + x.score, 0) / linked.length) : 0;
            return (
              <Card key={v.id}>
                <CardContent className="p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{v.channel}</div>
                  <div className="mt-1 text-base font-semibold">{v.name}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{linked.length} companies</span>
                    {avg > 0 && <ScoreBadge score={avg} />}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {vendorReadiness.map((vr) => {
            const v = vendors.find((x) => x.id === vr.vendorId);
            const co = companies.find((c) => c.id === vr.companyId);
            return (
              <Card key={vr.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold">{v?.name}</span>
                      <span className="ml-1 text-xs font-normal text-muted-foreground">· {v?.channel}</span>
                      <div className="text-xs font-normal text-muted-foreground">{co?.legalName}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={vr.status} />
                      <ScoreBadge score={vr.score} />
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
                    Approval likelihood: <span className="font-semibold text-foreground">{vr.approvalLikelihood}%</span>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Required documents</div>
                    <div className="space-y-1">
                      {vr.requiredDocs.map((d) => (
                        <div key={d.name} className="flex items-center justify-between rounded border border-border px-2 py-1 text-xs">
                          <span>{d.name}</span>
                          {d.have ? <Check className="h-4 w-4 text-success" /> : <X className="h-4 w-4 text-destructive" />}
                        </div>
                      ))}
                    </div>
                  </div>
                  {vr.pastSubmissions.length > 0 && (
                    <div>
                      <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Submission history</div>
                      {vr.pastSubmissions.map((s, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <span>{s.date}</span>
                          <StatusBadge status={s.result === "Approved" ? "Approved" : "Blocked"} />
                          {s.reason && <span className="ml-2 truncate text-muted-foreground">{s.reason}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-start gap-2 rounded-md bg-muted/50 p-2 text-xs">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 text-primary" />
                    <div>
                      <div className="font-medium text-foreground">{vr.aiNote}</div>
                      <div className="mt-0.5 text-muted-foreground">Next: {vr.nextStep}</div>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success("Vendor packet generated")}>
                    <Download className="mr-1 h-4 w-4" /> Generate vendor packet
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
