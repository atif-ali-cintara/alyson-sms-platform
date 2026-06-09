import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useRecommendations, useUpdateRecommendation } from "@/products/analyst/lib/queries";
import type { Recommendation } from "@/products/analyst/lib/types";
import { api } from "@/products/analyst/lib/api";
import { Check, X, Eye, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/recommendations")({ component: RecommendationsPage });

function RecommendationsPage() {
  const { data: items = [], isLoading } = useRecommendations();
  const updateMutation = useUpdateRecommendation();
  const qc = useQueryClient();

  if (isLoading) return <PageLoading />;

  const update = (id: string, status: Recommendation["status"]) => {
    updateMutation.mutate(
      { id, status },
      {
        onSuccess: () => toast.success(`Recommendation ${status.toLowerCase()}`),
        onError: () => toast.error("Update failed"),
      },
    );
  };

  const pending = items.filter((r) => r.status === "Pending").length;

  const approveAllLowRisk = async () => {
    try {
      await api.approveBulkRecommendations("low");
      toast.success("Low-risk recommendations approved");
      void qc.invalidateQueries({ queryKey: ["recommendations"] });
    } catch {
      toast.error("Bulk approve failed");
    }
  };

  return (
    <>
      <PageHeader
        title="AI Recommendations"
        subtitle={`${pending} recommendations pending approval, ranked by impact and urgency.`}
        actions={<CtaButton variant="primary" onClick={() => void approveAllLowRisk()}>Approve all low-risk</CtaButton>}
      />
      <div className="px-6 pb-10 space-y-3">
        {items.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{r.title}</h3>
                    <Badge tone={statusTone(r.risk)}>{r.risk} risk</Badge>
                    <Badge tone="brand">{r.confidence}% confidence</Badge>
                    {r.status !== "Pending" && <Badge tone={r.status === "Approved" ? "success" : r.status === "Rejected" ? "destructive" : "warning"}>{r.status}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1.5">{r.explanation}</p>
                  <div className="text-xs text-muted-foreground mt-1.5">
                    <span className="font-medium text-foreground">Expected impact:</span> {r.expectedImpact}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {r.metrics.map((m, i) => (
                      <div key={i} className="rounded-md border border-border bg-muted/30 px-2.5 py-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.label}</div>
                        <div className={`text-sm font-semibold tabular-nums ${m.tone === "good" ? "text-success" : m.tone === "bad" ? "text-destructive" : ""}`}>{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {r.status === "Pending" && (
                <div className="flex items-center gap-2 shrink-0">
                  <CtaButton variant="secondary" onClick={() => update(r.id, "Review")}><Eye className="h-3.5 w-3.5" />Review</CtaButton>
                  <CtaButton variant="secondary" onClick={() => update(r.id, "Rejected")}><X className="h-3.5 w-3.5" />Reject</CtaButton>
                  <CtaButton variant="primary" onClick={() => update(r.id, "Approved")}><Check className="h-3.5 w-3.5" />Approve</CtaButton>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
