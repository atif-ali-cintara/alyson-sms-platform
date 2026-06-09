import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreBadge, StatusBadge, ScoreBar } from "@/products/compliance/components/score-badge";
import { companies, issues, documents, landingPages, consentChecks, vendorReadiness, kpis } from "@/products/compliance/lib/mock-data";
import { Sparkles, TrendingUp, AlertTriangle, FileWarning, Building2, ShieldCheck, Globe, CheckSquare } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/")({
  head: () => ({ meta: [{ title: "Overview — Alyson Compliance" }] }),
  component: Overview,
});

const kpiCards = [
  { label: "Total Companies", value: kpis.total, icon: Building2 },
  { label: "Ready", value: kpis.ready, icon: ShieldCheck, tone: "success" as const },
  { label: "Needs Review", value: kpis.needsReview, icon: AlertTriangle, tone: "warning" as const },
  { label: "Blocked", value: kpis.blocked, icon: AlertTriangle, tone: "destructive" as const },
  { label: "Avg Compliance", value: kpis.avgCompliance, icon: TrendingUp, suffix: "/100" },
  { label: "Avg Vendor Readiness", value: kpis.avgVendor, icon: ShieldCheck, suffix: "/100" },
  { label: "Critical Issues", value: kpis.criticalIssues, icon: AlertTriangle, tone: "destructive" as const },
  { label: "Expiring Documents", value: kpis.expiringDocs, icon: FileWarning, tone: "warning" as const },
  { label: "Landing Pages Scanned", value: kpis.landingScans, icon: Globe },
  { label: "Consent QA Failures", value: kpis.consentFails, icon: CheckSquare, tone: "warning" as const },
];

function Overview() {
  const top = [...companies].sort((a, b) => b.scores.compliance - a.scores.compliance).slice(0, 5);
  const needsAction = companies.filter((c) => ["Needs Review", "Warning", "Blocked", "Critical"].includes(c.status)).slice(0, 5);
  const critical = issues.filter((i) => i.severity === "Critical" || i.severity === "High").slice(0, 5);
  const expiring = documents.filter((d) => d.status === "Expiring Soon" || d.status === "Expired");
  const lpFails = landingPages.filter((l) => l.status !== "Approved").slice(0, 5);

  return (
    <div>
      <PageHeader title="Compliance Overview" description="Company readiness, vendor approval, landing page QA, and consent health across the portfolio." />
      <div className="space-y-6 p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {kpiCards.map((k) => (
            <Card key={k.label}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{k.label}</span>
                  <k.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                  {k.value}{k.suffix && <span className="text-base text-muted-foreground">{k.suffix}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Highest-scoring companies</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {top.map((c) => (
                <Link key={c.id} to="/apps/compliance/companies/$id" params={{ id: c.id }} className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted/40">
                  <div>
                    <div className="text-sm font-medium">{c.legalName}</div>
                    <div className="text-xs text-muted-foreground">{c.dbas.join(" · ")}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={c.status} />
                    <ScoreBadge score={c.scores.compliance} />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Compliance Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p><span className="font-semibold text-foreground">{kpis.ready} of {kpis.total}</span> companies are vendor-ready.</p>
              <p>The biggest blockers right now are <span className="font-semibold text-destructive">Pinecrest Holdings</span> and <span className="font-semibold text-destructive">Quantum Tutors</span> — missing legal identity proof and using free or suspicious domains.</p>
              <p>3 leases and utility bills expire within 30 days. Recommend prioritizing <span className="font-semibold text-foreground">Summit Loans DBA evidence</span> to unblock SMS submissions.</p>
              <p>Top performers: <span className="font-semibold text-foreground">Coastal Wellness</span>, <span className="font-semibold text-foreground">Northwind Solar</span>, <span className="font-semibold text-foreground">Harbor Insurance</span>.</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Companies needing action</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {needsAction.map((c) => (
                <Link key={c.id} to="/apps/compliance/companies/$id" params={{ id: c.id }} className="block rounded-md border border-border p-3 hover:bg-muted/40">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{c.legalName}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{c.nextAction}</div>
                  <div className="mt-2"><ScoreBar score={c.scores.compliance} label="Compliance" /></div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Critical compliance issues</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {critical.map((i) => (
                <div key={i.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{i.title}</span>
                    <StatusBadge status={i.severity === "Critical" ? "Critical" : "Warning"} />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">Owner: {i.owner} · Due {i.due}</div>
                  <div className="mt-1 text-xs">{i.fix}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Vendor readiness</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {vendorReadiness.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="text-sm font-medium">{v.vendorId.replace("v_", "")}</div>
                    <div className="text-xs text-muted-foreground">{companies.find((c) => c.id === v.companyId)?.legalName}</div>
                  </div>
                  <ScoreBadge score={v.score} />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Landing page QA</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {lpFails.map((l) => (
                <div key={l.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-sm font-medium">{l.url}</span>
                    <ScoreBadge score={l.score} />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{l.fixes[0] || "—"}</div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Document expirations</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {expiring.length === 0 && <p className="text-sm text-muted-foreground">No expiring documents.</p>}
              {expiring.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="text-sm font-medium">{d.name}</div>
                    <div className="text-xs text-muted-foreground">Expires {d.expiresAt}</div>
                  </div>
                  <StatusBadge status={d.status === "Expired" ? "Critical" : "Warning"} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Consent QA — recently changed</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {consentChecks.map((c) => (
                <div key={c.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-xs text-muted-foreground">{c.url}</span>
                    <ScoreBadge score={c.score} />
                  </div>
                  <div className="mt-1 text-sm font-medium">{c.fix === "None" ? "All TCPA checks passing" : c.fix}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
