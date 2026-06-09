import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, ShieldAlert, ShieldCheck, TrendingDown } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { computePlatformRisks, fleetRisk, levelTone } from "@/products/capacity/lib/risk";
import { platforms } from "@/products/capacity/lib/mockData";

export const Route = createFileRoute("/apps/capacity/risk")({
  head: () => ({ meta: [{ title: "Carrier Risk · Alyson" }] }),
  component: RiskPage,
});

function RiskPage() {
  const risks = computePlatformRisks();
  const fleet = fleetRisk(risks);
  const critical = risks.filter((r) => r.level === "critical" || r.level === "high");

  return (
    <div>
      <PageHeader
        title="Carrier Flagging Risk"
        subtitle="Likelihood of suspension based on replies, unsubs, and complaints."
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard
            label="Fleet risk score"
            icon={ShieldAlert}
            value={`${fleet.avg}%`}
            hint={`Level: ${fleet.level}`}
            deltaTone={fleet.level === "low" ? "positive" : "negative"}
          />
          <KpiCard label="Worst platform" icon={AlertTriangle} value={fleet.worst.platformName} hint={`${fleet.worst.score}% risk`} />
          <KpiCard label="Critical platforms" icon={TrendingDown} value={String(critical.length)} hint="Score ≥ 55" />
          <KpiCard label="Healthy platforms" icon={ShieldCheck} value={String(risks.filter((r) => r.level === "low").length)} />
        </div>

        {critical.length > 0 && (
          <Card className="mt-6 border-destructive/30 bg-destructive/5">
            <CardHeader
              title="Action required"
              subtitle="One or more platforms exceed the 55% suspension-risk threshold."
              right={<StatusPill tone="destructive">High risk</StatusPill>}
            />
            <div className="space-y-3 px-5 py-4">
              {critical.map((r) => (
                <div key={r.platformId} className="text-sm">
                  <span className="font-semibold text-foreground">{r.platformName}</span>
                  <span className="ml-2 text-muted-foreground">— {r.recommendations[0]}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {risks.map((r) => {
            const carrier = platforms.find((p) => p.id === r.platformId)?.carrier;
            return (
            <Card key={r.platformId}>
              <CardHeader
                title={r.platformName}
                subtitle={`Carrier: ${carrier ?? "—"} · Risk ${r.score}% (${r.level})`}
                right={<StatusPill tone={levelTone(r.level)}>{r.level}</StatusPill>}
              />
              <div className="px-5 py-4">
                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${r.score}%`,
                      background:
                        r.level === "critical" || r.level === "high"
                          ? "var(--destructive)"
                          : r.level === "moderate"
                            ? "var(--warning)"
                            : "var(--success)",
                    }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <Stat label="Unsub" value={`${r.unsubRate}%`} />
                  <Stat label="STOP" value={String(r.stopCount)} />
                  <Stat label="Litigators" value={String(r.litigatorCount)} />
                </div>

                <div className="mt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Contributing factors
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {r.factors.map((f) => (
                      <li key={f.label} className="flex items-center justify-between">
                        <span className="text-muted-foreground">{f.label}</span>
                        <span className="tabular-nums text-foreground">
                          {f.contribution}/{f.weight}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Recommended actions
                  </div>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-foreground">
                    {r.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}
