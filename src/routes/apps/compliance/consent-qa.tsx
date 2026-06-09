import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreBadge, StatusBadge } from "@/products/compliance/components/score-badge";
import { Button } from "@/components/ui/button";
import { consentChecks, companies } from "@/products/compliance/lib/mock-data";
import { Check, X, Sparkles, Copy, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/consent-qa")({
  head: () => ({ meta: [{ title: "Consent QA — Alyson Compliance" }] }),
  component: ConsentQA,
});

function Yes({ ok }: { ok: boolean }) {
  return ok ? <Check className="h-4 w-4 text-success" /> : <X className="h-4 w-4 text-destructive" />;
}

function ConsentQA() {
  return (
    <div>
      <PageHeader title="Consent QA" description="TCPA-aligned consent checkbox inspection. Used by SMS Analyst and AI Calling pre-send." />
      <div className="space-y-4 p-6">
        <div className="grid gap-4 lg:grid-cols-2">
          {consentChecks.map((c) => {
            const co = companies.find((x) => x.id === c.companyId);
            return (
              <Card key={c.id}>
                <CardHeader>
                  <CardTitle className="flex items-start justify-between gap-2 text-sm">
                    <span className="truncate">{c.url}</span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={c.status} />
                      <ScoreBadge score={c.score} />
                    </div>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">{co?.legalName}</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    <Row label="Checkbox exists" ok={c.checkboxExists} />
                    <Row label="SMS / text consent language" ok={c.smsLanguage} />
                    <Row label="Automated message language" ok={c.automatedLanguage} />
                    <Row label="Frequency mentioned" ok={c.frequency} />
                    <Row label="Msg & data rates disclosure" ok={c.ratesDisclosure} />
                    <Row label="Opt-out instructions" ok={c.optOut} />
                    <Row label="Consent is optional" ok={c.optional} />
                    <div className="flex items-center justify-between rounded border border-dashed border-border px-2 py-1 text-muted-foreground">
                      <span>Pre-checked detection</span>
                      <span className="inline-flex items-center gap-1 text-[11px]"><Clock className="h-3 w-3" /> Planned</span>
                    </div>
                  </div>

                  {c.fix !== "None" && (
                    <div className="rounded-md border border-warning/30 bg-warning/10 p-2 text-xs">
                      <div className="font-semibold text-warning-foreground">Severity: {c.severity}</div>
                      <div className="mt-0.5">{c.fix}</div>
                    </div>
                  )}

                  <div className="rounded-md border border-border bg-muted/40 p-3">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1 text-xs font-semibold text-foreground"><Sparkles className="h-3.5 w-3.5 text-primary" /> AI rewrite</span>
                      <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(c.rewrite); toast.success("Copied"); }}>
                        <Copy className="mr-1 h-3 w-3" /> Copy
                      </Button>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground">{c.rewrite}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded border border-border px-2 py-1">
      <span className="text-muted-foreground">{label}</span>
      <Yes ok={ok} />
    </div>
  );
}
