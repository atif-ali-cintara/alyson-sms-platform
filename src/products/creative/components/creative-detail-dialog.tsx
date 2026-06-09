import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { evaluateCompliance, SEVERITY_LABEL, type Severity } from "@/lib/compliance/engine";
import type { Creative } from "@/products/creative/lib/mock-data";
import { fmtPct } from "@/products/creative/lib/mock-data";
import type { EmailStats, GoogleAdsStats, ChannelRiskLevel } from "@/products/creative/lib/multichannel";
import { evaluateEmailCompliance, evaluateGoogleAdsCompliance } from "@/products/creative/lib/multichannel";

function sevClass(s: Severity | "critical" | "high" | "medium" | "low") {
  if (s === "critical") return "border-destructive/40 text-destructive bg-destructive/10";
  if (s === "high") return "border-destructive/40 text-destructive";
  if (s === "medium") return "border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/15";
  return "border-muted-foreground/30 text-muted-foreground";
}

function riskClass(level: ChannelRiskLevel | "Low" | "Medium" | "High" | "Critical") {
  if (level === "Critical" || level === "High Risk" || level === "High") return "border-destructive/40 text-destructive bg-destructive/10";
  if (level === "Medium Risk" || level === "Medium") return "border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/15";
  return "border-[color:var(--success)]/40 text-[color:var(--success)]";
}

function Verdict({ safe, label }: { safe: boolean; label: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-md border p-3 ${safe ? "border-[color:var(--success)]/30 bg-[color:var(--success)]/5" : "border-destructive/30 bg-destructive/5"}`}>
      {safe ? <ShieldCheck className="h-5 w-5 text-[color:var(--success)] mt-0.5" /> : <ShieldAlert className="h-5 w-5 text-destructive mt-0.5" />}
      <div className="text-sm">
        <div className="font-medium">{safe ? "Why it's safe" : "Why it's risky"}</div>
        <div className="text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

// ============ SMS ============
export function SmsCreativeDetailDialog({
  creative, open, onOpenChange,
}: { creative: Creative | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  if (!creative) return null;
  const report = evaluateCompliance(creative.text, creative);
  const safe = report.findings.filter((f) => f.severity === "critical" || f.severity === "high").length === 0
    && creative.smsBillingRisk === "1X Safe";
  const verdict = safe
    ? `Passes ${report.passed}/${report.total} TCPA/CTIA/10DLC checks with score ${report.score}. Carrier risk: ${report.carrierRisk}. Billing: ${creative.smsBillingRisk}.`
    : `Score ${report.score}/100 (${report.grade}). ${report.findings.length} issue${report.findings.length === 1 ? "" : "s"} found across TCPA/CTIA/10DLC. Carrier risk: ${report.carrierRisk}. Billing: ${creative.smsBillingRisk}.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{creative.id}</span>
            <Badge variant="outline">SMS</Badge>
            <Badge variant="outline">Send #{creative.sendStage}</Badge>
            <Badge variant="secondary">{creative.status}</Badge>
          </DialogTitle>
          <DialogDescription>{creative.brand} · {creative.offerType} · {creative.angle}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-3">
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm leading-relaxed whitespace-pre-wrap">{creative.text}</div>

            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Score</div><div className="text-base font-semibold tabular-nums">{report.score}<span className="text-xs text-muted-foreground"> ({report.grade})</span></div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Chars</div><div className="text-base font-semibold tabular-nums">{creative.characterCount}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Expanded</div><div className="text-base font-semibold tabular-nums">~{creative.estimatedExpandedLength}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Billing</div><div className="text-sm font-semibold">{creative.smsBillingRisk}</div></div>
            </div>

            <Verdict safe={safe} label={verdict} />

            <div>
              <div className="text-sm font-medium mb-2">Compliance findings</div>
              {report.findings.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[color:var(--success)]"><CheckCircle2 className="h-4 w-4" /> No TCPA/CTIA/10DLC issues detected.</div>
              ) : (
                <ul className="space-y-2">
                  {report.findings.map((f) => (
                    <li key={f.ruleId} className="rounded-md border p-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{f.law}</Badge>
                        <Badge variant="outline" className={sevClass(f.severity)}>{SEVERITY_LABEL[f.severity]}</Badge>
                        <div className="text-sm font-medium">{f.title}</div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{f.message}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {report.riskyWords.length > 0 && (
              <>
                <Separator />
                <div>
                  <div className="text-sm font-medium mb-2 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[color:var(--warning-foreground)]" /> Risky phrases matched <Badge variant="outline" className={riskClass(report.carrierRisk)}>{report.carrierRisk} carrier risk</Badge></div>
                  <div className="flex flex-wrap gap-1">
                    {report.riskyWords.map((h, i) => (
                      <Badge key={i} variant="outline" className={sevClass(h.severity)}>{h.phrase} <span className="ml-1 opacity-70">· {h.category}</span></Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            <Separator />
            <div className="text-xs text-muted-foreground">
              Placeholders: {creative.placeholders.length ? creative.placeholders.join(", ") : "none"}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// ============ EMAIL ============
export function EmailCreativeDetailDialog({
  stat, open, onOpenChange,
}: { stat: EmailStats | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  if (!stat) return null;
  const c = stat.creative;
  const report = evaluateEmailCompliance(c);
  const safe = report.riskLevel === "Low Risk";
  const verdict = safe
    ? `CAN-SPAM/CASL score ${report.score} (${report.grade}). Unsubscribe link and physical address present, subject clean. Open ${fmtPct(stat.openRate)} / unsub ${fmtPct(stat.unsubRate)} within healthy bands.`
    : `${report.findings.length} CAN-SPAM/CASL issue${report.findings.length === 1 ? "" : "s"}. Score ${report.score}/100 (${report.grade}). Risk level: ${report.riskLevel}. Unsub rate ${fmtPct(stat.unsubRate)}, bounce ${fmtPct(stat.bounceRate)}.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{c.id}</span>
            <Badge variant="outline">Email</Badge>
            <Badge variant="outline">Send #{c.campaignStage}</Badge>
            <Badge variant="secondary">{c.status}</Badge>
          </DialogTitle>
          <DialogDescription>{c.brand} · {c.campaign}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-3">
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 space-y-1">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Subject</div>
              <div className="text-sm font-medium">{c.subjectLine}</div>
              <div className="text-xs text-muted-foreground italic">{c.preheader}</div>
              <Separator className="my-2" />
              <div className="text-sm leading-relaxed whitespace-pre-wrap">{c.body}</div>
              <div className="text-xs text-muted-foreground pt-1">CTA: <span className="font-medium">{c.cta}</span></div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Score</div><div className="text-base font-semibold tabular-nums">{report.score}<span className="text-xs text-muted-foreground"> ({report.grade})</span></div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Open</div><div className="text-base font-semibold tabular-nums">{fmtPct(stat.openRate)}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Click</div><div className="text-base font-semibold tabular-nums">{fmtPct(stat.clickRate)}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Unsub</div><div className="text-base font-semibold tabular-nums">{fmtPct(stat.unsubRate)}</div></div>
            </div>

            <Verdict safe={safe} label={verdict} />

            <div>
              <div className="text-sm font-medium mb-2">Compliance findings</div>
              {report.findings.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[color:var(--success)]"><CheckCircle2 className="h-4 w-4" /> No CAN-SPAM / CASL issues detected.</div>
              ) : (
                <ul className="space-y-2">
                  {report.findings.map((f, i) => (
                    <li key={i} className="rounded-md border p-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{f.law}</Badge>
                        <Badge variant="outline" className={sevClass(f.severity)}>{f.severity}</Badge>
                        <div className="text-sm font-medium">{f.title}</div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{f.message}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Separator />
            <div className="text-xs text-muted-foreground flex flex-wrap gap-3">
              <span>Unsubscribe link: {c.hasUnsubscribeLink ? "✓ present" : "✗ missing"}</span>
              <span>Physical address: {c.hasPhysicalAddress ? "✓ present" : "✗ missing"}</span>
              <span>Placeholders: {c.placeholders.length ? c.placeholders.join(", ") : "none"}</span>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// ============ GOOGLE ADS ============
export function GAdsCreativeDetailDialog({
  stat, open, onOpenChange,
}: { stat: GoogleAdsStats | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  if (!stat) return null;
  const c = stat.creative;
  const report = evaluateGoogleAdsCompliance(c);
  const safe = report.riskLevel === "Low Risk" && c.status !== "Disapproved";
  const verdict = safe
    ? `Google Ads policy score ${report.score} (${report.grade}). Headlines/descriptions within limits, HTTPS final URL, no restricted vocabulary. Quality Score ${stat.qualityScore}/10, CTR ${fmtPct(stat.ctr)}.`
    : `${report.findings.length} policy issue${report.findings.length === 1 ? "" : "s"} — score ${report.score}/100 (${report.grade}), risk ${report.riskLevel}. ${c.status === "Disapproved" ? "Ad is currently disapproved by Google. " : ""}QS ${stat.qualityScore}/10.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{c.id}</span>
            <Badge variant="outline">Google Ads</Badge>
            <Badge variant={c.status === "Disapproved" ? "destructive" : "secondary"}>{c.status}</Badge>
          </DialogTitle>
          <DialogDescription>{c.brand} · {c.campaign}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-3">
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 space-y-2">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Headlines</div>
                <ul className="text-sm space-y-0.5">
                  {c.headlines.map((h, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-2">
                      <span>• {h}</span>
                      <span className={`text-[11px] tabular-nums ${h.length > 30 ? "text-destructive" : "text-muted-foreground"}`}>{h.length}/30</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Separator />
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Descriptions</div>
                <ul className="text-sm space-y-1">
                  {c.descriptions.map((d, i) => (
                    <li key={i}>
                      <div>{d}</div>
                      <div className={`text-[11px] tabular-nums ${d.length > 90 ? "text-destructive" : "text-muted-foreground"}`}>{d.length}/90</div>
                    </li>
                  ))}
                </ul>
              </div>
              <Separator />
              <div className="text-xs text-muted-foreground break-all">Final URL: {c.finalUrl}</div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="rounded-md border p-2"><div className="text-muted-foreground">Score</div><div className="text-base font-semibold tabular-nums">{report.score}<span className="text-xs text-muted-foreground"> ({report.grade})</span></div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">QS</div><div className="text-base font-semibold tabular-nums">{stat.qualityScore}/10</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">CTR</div><div className="text-base font-semibold tabular-nums">{fmtPct(stat.ctr)}</div></div>
              <div className="rounded-md border p-2"><div className="text-muted-foreground">CPC</div><div className="text-base font-semibold tabular-nums">${stat.cpc.toFixed(2)}</div></div>
            </div>

            <Verdict safe={safe} label={verdict} />

            <div>
              <div className="text-sm font-medium mb-2">Compliance findings</div>
              {report.findings.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[color:var(--success)]"><CheckCircle2 className="h-4 w-4" /> No Google Ads policy issues detected.</div>
              ) : (
                <ul className="space-y-2">
                  {report.findings.map((f, i) => (
                    <li key={i} className="rounded-md border p-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{f.law}</Badge>
                        <Badge variant="outline" className={sevClass(f.severity)}>{f.severity}</Badge>
                        <div className="text-sm font-medium">{f.title}</div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{f.message}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
