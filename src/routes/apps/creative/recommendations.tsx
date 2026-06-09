import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RiskBadge, RecommendationBadge } from "@/products/creative/components/risk-badge";
import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { getCreativeStats, fmtPct, fmtRpm, type CreativeStats } from "@/products/creative/lib/mock-data";
import {
  getEmailStats,
  getGoogleAdsStats,
  type EmailStats,
  type GoogleAdsStats,
  type Channel,
  type ChannelRiskLevel,
} from "@/products/creative/lib/multichannel";
import { rewriteCreative } from "@/products/creative/lib/rewrite.functions";
import { AlertTriangle, CheckCircle2, Lightbulb, Loader2, Sparkles, Copy } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/creative/recommendations")({
  head: () => ({ meta: [{ title: "Recommendations" }] }),
  component: Recs,
});

// ---------- SMS diagnosis ----------
function diagnoseSms(s: CreativeStats): string[] {
  const issues: string[] = [];
  const text = s.creative.text;
  if (!/\b(stop|end|cancel|unsubscribe|opt[\s-]?out|quit)\b/i.test(text))
    issues.push("Missing opt-out instruction (e.g. 'Reply STOP to opt out')");
  if (!/#customField1#|#link#|https?:\/\//i.test(text))
    issues.push("No link / CTA placeholder");
  if (s.creative.smsBillingRisk !== "1X Safe")
    issues.push(`SMS billing risk: ${s.creative.smsBillingRisk} — trim copy below 155 chars`);
  if ((s.totalKnownUnsubRate ?? 0) > 0.02)
    issues.push(`High unsubscribe rate (${fmtPct(s.totalKnownUnsubRate)}) — exceeds 2% KPI`);
  if ((s.websiteUnsubRate ?? 0) > 0.012)
    issues.push(`Elevated website unsub rate (${fmtPct(s.websiteUnsubRate)})`);
  if ((s.deliveryRate ?? 1) < 0.9)
    issues.push(`Low delivery rate (${fmtPct(s.deliveryRate)}) — below 90% target`);
  if (s.complianceRisk !== "Low Risk") {
    const top = s.compliance.findings.slice(0, 2).map((f) => f.title).join("; ");
    issues.push(`Compliance ${s.complianceRisk}: ${top || "review wording"}`);
  }
  if (s.compliance.riskyWords.length > 0)
    issues.push(`Risky phrases: ${s.compliance.riskyWords.slice(0, 3).map((r) => r.phrase).join(", ")}`);
  if ((s.rpm ?? 0) < 200 && s.delivered > 1000)
    issues.push(`Weak RPM ($${(s.rpm ?? 0).toFixed(0)}) at scale`);
  return issues;
}

function diagnoseEmail(s: EmailStats): string[] {
  const issues: string[] = [];
  s.compliance.findings.forEach((f) => issues.push(`${f.title}: ${f.message}`));
  if (s.openRate < 0.18) issues.push(`Low open rate (${fmtPct(s.openRate)}) — below 18% benchmark`);
  if (s.clickRate < 0.03) issues.push(`Low click rate (${fmtPct(s.clickRate)})`);
  if (s.bounceRate > 0.02) issues.push(`High bounce rate (${fmtPct(s.bounceRate)}) — exceeds 2%`);
  if (s.unsubRate > 0.01) issues.push(`High unsubscribe rate (${fmtPct(s.unsubRate)}) — exceeds 1%`);
  return issues;
}

function diagnoseGads(s: GoogleAdsStats): string[] {
  const issues: string[] = [];
  s.compliance.findings.forEach((f) => issues.push(`${f.title}: ${f.message}`));
  if (s.ctr < 0.02) issues.push(`Low CTR (${fmtPct(s.ctr)}) — below 2% benchmark`);
  if (s.qualityScore < 6) issues.push(`Quality Score ${s.qualityScore}/10 — below 6 target`);
  if (s.conversionRate < 0.05) issues.push(`Low conversion rate (${fmtPct(s.conversionRate)})`);
  if (s.creative.status === "Disapproved") issues.push("Ad is currently DISAPPROVED by Google");
  return issues;
}

// ---------- shared rewrite card ----------
type Rewrite = { text: string; whatChanged: string };
type RewriteState = { loading: boolean; rewrites?: Rewrite[]; error?: string };

function complianceBadgeClass(level: ChannelRiskLevel | string) {
  if (level === "Critical" || level === "High Risk")
    return "text-destructive border-destructive/40";
  if (level === "Medium Risk")
    return "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40";
  return "text-[color:var(--success)] border-[color:var(--success)]/30";
}

function RewriteBlock({
  channel,
  sourceText,
  issues,
  brand,
  stage,
  offerType,
}: {
  channel: Channel;
  sourceText: string;
  issues: string[];
  brand?: string;
  stage?: number;
  offerType?: string;
}) {
  const rewrite = useServerFn(rewriteCreative);
  const [state, setState] = useState<RewriteState>({ loading: false });

  async function handleGenerate() {
    setState({ loading: true });
    try {
      const res = await rewrite({
        data: { text: sourceText, sendStage: stage, offerType, brand, issues, channel },
      });
      setState({ loading: false, rewrites: res.rewrites });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate rewrites";
      setState({ loading: false, error: msg });
      toast.error(msg);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-medium text-[color:var(--success)] flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5" />
          AI compliant rewrites
        </div>
        <Button size="sm" variant="outline" onClick={handleGenerate} disabled={state.loading}>
          {state.loading ? (
            <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />Generating…</>
          ) : state.rewrites ? "Regenerate" : "Generate rewrites"}
        </Button>
      </div>
      {!state.rewrites && !state.loading && !state.error && (
        <div className="text-xs text-muted-foreground italic">
          Click "Generate rewrites" — AI will apply {channel} compliance rules to fix this creative.
        </div>
      )}
      {state.error && <div className="text-xs text-destructive">{state.error}</div>}
      {state.rewrites && (
        <div className="space-y-2">
          {state.rewrites.map((r, i) => (
            <div key={i} className="rounded-md border border-[color:var(--success)]/30 bg-[color:var(--success)]/5 p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-medium">Option {i + 1}</div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2"
                  onClick={() => {
                    navigator.clipboard.writeText(r.text);
                    toast.success("Copied to clipboard");
                  }}
                >
                  <Copy className="h-3 w-3 mr-1" />Copy
                </Button>
              </div>
              <div className="text-xs whitespace-pre-wrap">{r.text}</div>
              <div className="text-[11px] text-muted-foreground">
                <span className="font-medium">Changed:</span> {r.whatChanged}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IssuesList({ issues }: { issues: string[] }) {
  return (
    <div>
      <div className="text-xs font-medium text-destructive mb-1.5">What's wrong</div>
      <ul className="space-y-1">
        {issues.map((i) => (
          <li key={i} className="text-xs text-destructive flex items-start gap-1.5">
            <span className="mt-1.5 inline-block h-1 w-1 rounded-full bg-destructive shrink-0" />
            <span>{i}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- SMS card ----------
function SmsRiskCard({ s, issues }: { s: CreativeStats; issues: string[] }) {
  return (
    <Card className="border-destructive/30">
      <CardHeader className="pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            {s.creative.id}
            <Badge variant="outline">#{s.creative.sendStage}</Badge>
            <Badge variant="outline">{s.creative.offerType}</Badge>
          </CardTitle>
          <div className="flex flex-wrap gap-1.5">
            <RecommendationBadge rec={s.recommendation} />
            <RiskBadge level={s.risk} />
            <Badge variant="outline" className={complianceBadgeClass(s.complianceRisk)}>
              TCPA {s.complianceRisk}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
          {s.creative.text}
        </div>
        <IssuesList issues={issues} />
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div><div className="text-muted-foreground">RPM</div><div className="font-medium">{fmtRpm(s.rpm)}</div></div>
          <div><div className="text-muted-foreground">Lead %</div><div className="font-medium">{fmtPct(s.leadRate)}</div></div>
          <div><div className="text-muted-foreground">Unsub %</div><div className="font-medium">{fmtPct(s.totalKnownUnsubRate)}</div></div>
          <div><div className="text-muted-foreground">Composite</div><div className="font-medium">{s.compositeScore?.toFixed(0) ?? "—"}</div></div>
        </div>
        <Separator />
        <RewriteBlock
          channel="SMS"
          sourceText={s.creative.text}
          issues={issues}
          brand={s.creative.brand}
          stage={s.creative.sendStage}
          offerType={s.creative.offerType}
        />
      </CardContent>
    </Card>
  );
}

// ---------- Email card ----------
function EmailRiskCard({ s, issues }: { s: EmailStats; issues: string[] }) {
  const source = `Subject: ${s.creative.subjectLine}\nPreheader: ${s.creative.preheader}\n\n${s.creative.body}\n\nCTA: ${s.creative.cta}`;
  return (
    <Card className="border-destructive/30">
      <CardHeader className="pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            {s.creative.id}
            <Badge variant="outline">Stage {s.creative.campaignStage}</Badge>
            <Badge variant="outline">{s.creative.campaign}</Badge>
          </CardTitle>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className={complianceBadgeClass(s.compliance.riskLevel)}>
              CAN-SPAM {s.compliance.riskLevel}
            </Badge>
            <Badge variant="outline">Action: {s.riskAction}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm space-y-1">
          <div className="font-medium">{s.creative.subjectLine}</div>
          <div className="text-xs text-muted-foreground">{s.creative.preheader}</div>
          <div className="text-xs whitespace-pre-wrap pt-1">{s.creative.body}</div>
        </div>
        <IssuesList issues={issues} />
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div><div className="text-muted-foreground">Open %</div><div className="font-medium">{fmtPct(s.openRate)}</div></div>
          <div><div className="text-muted-foreground">Click %</div><div className="font-medium">{fmtPct(s.clickRate)}</div></div>
          <div><div className="text-muted-foreground">Bounce %</div><div className="font-medium">{fmtPct(s.bounceRate)}</div></div>
          <div><div className="text-muted-foreground">Unsub %</div><div className="font-medium">{fmtPct(s.unsubRate)}</div></div>
        </div>
        <Separator />
        <RewriteBlock
          channel="Email"
          sourceText={source}
          issues={issues}
          brand={s.creative.brand}
          stage={s.creative.campaignStage}
          offerType={s.creative.campaign}
        />
      </CardContent>
    </Card>
  );
}

// ---------- GAds card ----------
function GadsRiskCard({ s, issues }: { s: GoogleAdsStats; issues: string[] }) {
  const source = `Headlines:\n- ${s.creative.headlines.join("\n- ")}\n\nDescriptions:\n- ${s.creative.descriptions.join("\n- ")}\n\nFinal URL: ${s.creative.finalUrl}`;
  return (
    <Card className="border-destructive/30">
      <CardHeader className="pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm flex items-center gap-2 flex-wrap">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            {s.creative.id}
            <Badge variant="outline">Stage {s.creative.campaignStage}</Badge>
            <Badge variant="outline">{s.creative.campaign}</Badge>
          </CardTitle>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className={complianceBadgeClass(s.compliance.riskLevel)}>
              Policy {s.compliance.riskLevel}
            </Badge>
            <Badge variant="outline">Action: {s.riskAction}</Badge>
            {s.creative.status === "Disapproved" && (
              <Badge variant="outline" className="text-destructive border-destructive/40">Disapproved</Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs space-y-2">
          <div>
            <div className="font-medium mb-1">Headlines</div>
            <ul className="space-y-0.5">
              {s.creative.headlines.map((h, i) => (
                <li key={i}>• {h} <span className="text-muted-foreground">({h.length})</span></li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-medium mb-1">Descriptions</div>
            <ul className="space-y-0.5">
              {s.creative.descriptions.map((d, i) => (
                <li key={i}>• {d} <span className="text-muted-foreground">({d.length})</span></li>
              ))}
            </ul>
          </div>
          <div className="text-muted-foreground">{s.creative.finalUrl}</div>
        </div>
        <IssuesList issues={issues} />
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div><div className="text-muted-foreground">CTR</div><div className="font-medium">{fmtPct(s.ctr)}</div></div>
          <div><div className="text-muted-foreground">CPC</div><div className="font-medium">${s.cpc.toFixed(2)}</div></div>
          <div><div className="text-muted-foreground">Conv %</div><div className="font-medium">{fmtPct(s.conversionRate)}</div></div>
          <div><div className="text-muted-foreground">QS</div><div className="font-medium">{s.qualityScore}/10</div></div>
        </div>
        <Separator />
        <RewriteBlock
          channel="Google Ads"
          sourceText={source}
          issues={issues}
          brand={s.creative.brand}
          stage={s.creative.campaignStage}
          offerType={s.creative.campaign}
        />
      </CardContent>
    </Card>
  );
}

// ---------- channel panels ----------
const SEV_RANK: Record<string, number> = {
  Critical: 0, "High Risk": 1, "Medium Risk": 2, "Low Risk": 3, "Data Missing": 4,
};

function SmsPanel() {
  const stats = useMemo(() => getCreativeStats(), []);
  const risky = useMemo(() => {
    return stats
      .map((s) => ({ s, issues: diagnoseSms(s) }))
      .filter(({ s, issues }) =>
        issues.length > 0 ||
        s.complianceRisk !== "Low Risk" ||
        s.recommendation === "Retire" ||
        s.recommendation === "Suspend Immediately" ||
        s.recommendation === "Cooldown" ||
        s.recommendation === "Strong but Risky",
      )
      .sort((a, b) => {
        const r = SEV_RANK[a.s.complianceRisk] - SEV_RANK[b.s.complianceRisk];
        if (r !== 0) return r;
        return b.issues.length - a.issues.length;
      });
  }, [stats]);
  return <PanelShell count={risky.length}>
    {risky.slice(0, 30).map(({ s, issues }) => <SmsRiskCard key={s.creative.id} s={s} issues={issues} />)}
  </PanelShell>;
}

function EmailPanel() {
  const stats = useMemo(() => getEmailStats(), []);
  const risky = useMemo(() => stats
    .map((s) => ({ s, issues: diagnoseEmail(s) }))
    .filter(({ issues }) => issues.length > 0)
    .sort((a, b) => SEV_RANK[a.s.compliance.riskLevel] - SEV_RANK[b.s.compliance.riskLevel] || b.issues.length - a.issues.length),
    [stats]);
  return <PanelShell count={risky.length}>
    {risky.map(({ s, issues }) => <EmailRiskCard key={s.creative.id} s={s} issues={issues} />)}
  </PanelShell>;
}

function GadsPanel() {
  const stats = useMemo(() => getGoogleAdsStats(), []);
  const risky = useMemo(() => stats
    .map((s) => ({ s, issues: diagnoseGads(s) }))
    .filter(({ issues }) => issues.length > 0)
    .sort((a, b) => SEV_RANK[a.s.compliance.riskLevel] - SEV_RANK[b.s.compliance.riskLevel] || b.issues.length - a.issues.length),
    [stats]);
  return <PanelShell count={risky.length}>
    {risky.map(({ s, issues }) => <GadsRiskCard key={s.creative.id} s={s} issues={issues} />)}
  </PanelShell>;
}

function PanelShell({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <Card><CardContent className="p-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Risky creatives</div>
          <div className="text-2xl font-semibold tabular-nums text-destructive">{count}</div>
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-[color:var(--success)]" /> AI rewriter ready
        </div>
      </CardContent></Card>
      {count === 0 ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" />
          No risky creatives detected for this channel.
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">{children}</div>
      )}
    </div>
  );
}

function Recs() {
  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Lightbulb className="h-5 w-5 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recommendations</h1>
          <p className="text-sm text-muted-foreground">
            Risky creatives across every channel with diagnosis and on-demand AI rewrites that apply each channel's compliance rules.
          </p>
        </div>
      </div>
      <ChannelTabs sms={<SmsPanel />} email={<EmailPanel />} gads={<GadsPanel />} />
    </div>
  );
}
