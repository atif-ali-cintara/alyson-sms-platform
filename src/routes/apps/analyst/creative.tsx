import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge, statusTone } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useCreatives } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { fmtPct } from "@/products/analyst/lib/utils";
import { AlertTriangle, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/apps/analyst/creative")({ component: CreativePage });

function CreativePage() {
  const { data: creatives = [], isLoading } = useCreatives();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editCopy, setEditCopy] = useState("");
  const qc = useQueryClient();

  if (isLoading) return <PageLoading />;

  const selected = creatives.find((c) => c.id === (selectedId ?? creatives[0]?.id)) ?? creatives[0];
  if (!selected) return <PageLoading label="No creatives" />;

  const handleNew = async () => {
    try {
      const created = await api.createCreative({ theme: "Custom", copy: "Hi {first_name}, your offer is ready. Reply STOP to opt out." });
      toast.success("Creative variant created");
      setSelectedId(created.id);
      void qc.invalidateQueries({ queryKey: ["creatives"] });
    } catch {
      toast.error("Failed to create creative");
    }
  };

  const handleSave = async () => {
    try {
      await api.updateCreative(selected.id, { copy: editCopy || selected.copy, suggestion: selected.suggestion });
      toast.success("Creative saved");
      void qc.invalidateQueries({ queryKey: ["creatives"] });
    } catch {
      toast.error("Save failed");
    }
  };

  const handleAb = async () => {
    try {
      const r = await api.abTestCreative(selected.id);
      toast.success(r.message);
    } catch {
      toast.error("A/B test failed");
    }
  };

  return (
    <>
      <PageHeader title="Creative Intelligence" subtitle="Analyze SMS copy. STOP rate is the leading creative risk metric." actions={<CtaButton variant="primary" onClick={() => void handleNew()}>+ New variant</CtaButton>} />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-3">
        <div className="space-y-3">
          <Card className="overflow-hidden">
            <CardHeader title="All creatives" subtitle={`${creatives.length} active · grouped by theme`} />
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr className="h-10 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 text-left">Creative</th><th className="px-4 text-left">Theme</th>
                  <th className="px-4 text-right">CTR</th><th className="px-4 text-right">STOP</th><th className="px-4 text-right">Risk</th><th className="px-4 text-left">Flags</th>
                </tr>
              </thead>
              <tbody>
                {creatives.map((c) => (
                  <tr key={c.id} onClick={() => { setSelectedId(c.id); setEditCopy(""); }}
                    className={`border-b border-border last:border-0 h-12 cursor-pointer text-sm transition-colors ${selected.id === c.id ? "bg-accent/60" : "hover:bg-accent/40"}`}>
                    <td className="px-4 max-w-xs truncate font-medium">{c.copy.slice(0, 56)}…</td>
                    <td className="px-4 text-muted-foreground">{c.theme}</td>
                    <td className="px-4 text-right tabular-nums">{fmtPct(c.ctr, 1)}</td>
                    <td className={`px-4 text-right tabular-nums ${c.stopRate > 2.5 ? "text-destructive font-medium" : ""}`}>{fmtPct(c.stopRate, 1)}</td>
                    <td className={`px-4 text-right tabular-nums ${c.riskScore > 60 ? "text-destructive" : ""}`}>{c.riskScore}</td>
                    <td className="px-4">{c.flags.length > 0 ? <Badge tone="destructive">{c.flags.length} flag{c.flags.length > 1 ? "s" : ""}</Badge> : <Badge tone="success">Clean</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className="space-y-3">
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Creative detail</div>
            <textarea
              className="mt-2 w-full rounded-md border border-border bg-muted/40 p-3 text-sm font-mono min-h-[100px]"
              value={editCopy || selected.copy}
              onChange={(e) => setEditCopy(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="brand">{selected.theme}</Badge>
              <Badge tone={selected.riskScore > 60 ? "destructive" : selected.riskScore > 30 ? "warning" : "success"}>Risk {selected.riskScore}</Badge>
              <Badge tone={statusTone(selected.complianceScore > 80 ? "Safe" : selected.complianceScore > 60 ? "Warning" : "Critical")}>Compliance {selected.complianceScore}</Badge>
            </div>
            {selected.flags.length > 0 && (
              <div className="mt-4 rounded-md border border-destructive/20 bg-destructive/10 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" /> {selected.flags.length} risk flag(s)</div>
                <ul className="mt-2 space-y-1 text-xs">{selected.flags.map((f) => <li key={f}>· {f}</li>)}</ul>
              </div>
            )}
            <div className="mt-4">
              <div className="flex items-center gap-2 text-xs font-semibold"><Sparkles className="h-3.5 w-3.5 text-primary" /> AI critique</div>
              <p className="text-sm text-foreground/90 mt-1.5">{selected.aiCritique}</p>
            </div>
            <div className="mt-4 rounded-md border border-primary/20 bg-primary/5 p-3">
              <div className="text-xs font-semibold text-primary">Suggested improvement</div>
              <p className="text-sm mt-1">{selected.suggestion}</p>
            </div>
            <div className="mt-4 flex gap-2 justify-end">
              <CtaButton variant="secondary" onClick={() => void handleSave()}>Save variant</CtaButton>
              <CtaButton variant="primary" onClick={() => void handleAb()}>Run A/B test</CtaButton>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
