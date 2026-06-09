import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreBadge, ScoreBar } from "@/products/compliance/components/score-badge";
import { technicalTrust, companies } from "@/products/compliance/lib/mock-data";
import { Check, X, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/technical")({
  head: () => ({ meta: [{ title: "Technical Trust — Alyson Compliance" }] }),
  component: Tech,
});

function Tech() {
  return (
    <div>
      <PageHeader title="Technical Trust" description="Domain age, HTTPS, SPF/DKIM/DMARC, IP/infrastructure signals, and email domain alignment." />
      <div className="grid gap-4 p-6 lg:grid-cols-2">
        {technicalTrust.map((t) => {
          const co = companies.find((c) => c.id === t.companyId)!;
          return (
            <Card key={t.companyId}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm">
                  <span>{co.legalName}</span>
                  <ScoreBadge score={t.overall} />
                </CardTitle>
                <p className="text-xs text-muted-foreground">{co.website} · {co.emailDomain}</p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  <ScoreBar score={t.domainScore} label="Domain" />
                  <ScoreBar score={t.ipScore} label="IP" />
                  <ScoreBar score={t.emailDomainScore} label="Email domain" />
                  <ScoreBar score={t.securityScore} label="Security / HTTPS" />
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <Row label="HTTPS" ok={t.https} />
                  <Row label="SPF" ok={t.spf} />
                  <Row label="DKIM" ok={t.dkim} />
                  <Row label="DMARC" ok={t.dmarc} />
                  <Row label="No IP/domain mismatch" ok={!t.ipDomainMismatch} />
                  <Row label="Dedicated infrastructure" ok={!t.sharedInfra} />
                </div>
                <div className="text-xs text-muted-foreground">Domain age: <span className="font-semibold text-foreground">{t.domainAge}y</span></div>
                {t.warnings.length > 0 && (
                  <div className="rounded-md border border-warning/30 bg-warning/10 p-2 text-xs">
                    {t.warnings.map((w) => (
                      <div key={w} className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-warning-foreground" /> {w}</div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded border border-border px-2 py-1">
      <span className="text-muted-foreground">{label}</span>
      {ok ? <Check className="h-4 w-4 text-success" /> : <X className="h-4 w-4 text-destructive" />}
    </div>
  );
}
