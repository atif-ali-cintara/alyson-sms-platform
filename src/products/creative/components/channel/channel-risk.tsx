import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KpiCard } from "@/products/creative/components/kpi-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CheckCircle2, XCircle, Search } from "lucide-react";
import { getEmailStats, getGoogleAdsStats, type RiskAction } from "@/products/creative/lib/multichannel";
import { fmtPct } from "@/products/creative/lib/mock-data";

const actionTone: Record<RiskAction, string> = {
  Scale: "border-[color:var(--success)]/40 text-[color:var(--success)]",
  Test: "border-[color:var(--info)]/40 text-[color:var(--info)]",
  Cooldown: "border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/10",
  Retire: "border-destructive/40 text-destructive",
  Suspend: "border-destructive/60 bg-destructive/10 text-destructive",
};

function tone(bad: boolean) {
  return bad
    ? "text-destructive border-destructive/40 bg-destructive/10"
    : "text-[color:var(--success)] border-[color:var(--success)]/30 bg-[color:var(--success)]/10";
}

function riskBadge(level: string) {
  return (
    <Badge
      variant="outline"
      className={
        level === "Critical" || level === "High Risk"
          ? "text-destructive border-destructive/40"
          : level === "Medium Risk"
          ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
          : "text-[color:var(--success)] border-[color:var(--success)]/30"
      }
    >
      {level === "Low Risk" ? null : <AlertTriangle className="h-3 w-3 mr-1" />}
      {level}
    </Badge>
  );
}

// ============ EMAIL ============
const EMAIL_KPI = { deliveryMin: 0.95, openMin: 0.18, bounceMax: 0.02, unsubMax: 0.01 };

export function EmailRisk() {
  const stats = useMemo(() => getEmailStats(), []);
  const [q, setQ] = useState("");

  const audited = useMemo(() => {
    return stats.map((s) => {
      const text = `${s.creative.subjectLine} ${s.creative.body}`;
      const hasUnsub = s.creative.hasUnsubscribeLink || /\b(unsubscribe|opt[\s-]?out|manage preferences)\b/i.test(s.creative.body);
      const hasAddr = s.creative.hasPhysicalAddress;
      const hasPlaceholder = s.creative.placeholders.length > 0;
      const hasCta = !!s.creative.cta;
      const subjectOk = s.creative.subjectLine.length > 0 && s.creative.subjectLine.length <= 78;
      const noSpamTriggers = !/\b(free|win|guaranteed|risk[- ]?free|act now|urgent)\b/i.test(text) && !/[!?]{2,}/.test(text);
      const deliveryBreach = s.deliveryRate < EMAIL_KPI.deliveryMin;
      const openBreach = s.openRate < EMAIL_KPI.openMin;
      const bounceBreach = s.bounceRate > EMAIL_KPI.bounceMax;
      const unsubBreach = s.unsubRate > EMAIL_KPI.unsubMax;
      const issues =
        Number(!hasUnsub) + Number(!hasAddr) + Number(!subjectOk) + Number(!noSpamTriggers) +
        Number(deliveryBreach) + Number(openBreach) + Number(bounceBreach) + Number(unsubBreach);
      return {
        ...s,
        audit: { hasUnsub, hasAddr, hasPlaceholder, hasCta, subjectOk, noSpamTriggers, deliveryBreach, openBreach, bounceBreach, unsubBreach },
        issueCount: issues,
      };
    });
  }, [stats]);

  const filtered = audited.filter((s) =>
    !q ||
    s.creative.id.toLowerCase().includes(q.toLowerCase()) ||
    s.creative.subjectLine.toLowerCase().includes(q.toLowerCase()) ||
    s.creative.body.toLowerCase().includes(q.toLowerCase()),
  );
  const flagged = audited.filter((s) => s.issueCount > 0);

  const totals = useMemo(() => {
    const sent = stats.reduce((a, b) => a + b.sent, 0);
    const delivered = stats.reduce((a, b) => a + b.delivered, 0);
    const opens = stats.reduce((a, b) => a + b.opens, 0);
    const clicks = stats.reduce((a, b) => a + b.clicks, 0);
    const unsubs = stats.reduce((a, b) => a + b.unsubs, 0);
    const bounces = stats.reduce((a, b) => a + b.bounces, 0);
    return {
      deliveryRate: sent ? delivered / sent : 0,
      openRate: delivered ? opens / delivered : 0,
      clickRate: opens ? clicks / opens : 0,
      bounceRate: sent ? bounces / sent : 0,
      unsubRate: delivered ? unsubs / delivered : 0,
    };
  }, [stats]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label="Flagged" value={String(flagged.length)} tone={flagged.length ? "warning" : "success"} hint={`of ${stats.length}`} />
        <KpiCard label="Delivery" value={fmtPct(totals.deliveryRate)} tone={totals.deliveryRate < EMAIL_KPI.deliveryMin ? "warning" : "success"} hint="target ≥ 95%" />
        <KpiCard label="Open rate" value={fmtPct(totals.openRate)} tone={totals.openRate < EMAIL_KPI.openMin ? "warning" : "info"} hint="target ≥ 18%" />
        <KpiCard label="Bounce %" value={fmtPct(totals.bounceRate)} tone={totals.bounceRate > EMAIL_KPI.bounceMax ? "warning" : "success"} hint="KPI ≤ 2%" />
        <KpiCard label="Unsub rate" value={fmtPct(totals.unsubRate)} tone={totals.unsubRate > EMAIL_KPI.unsubMax ? "warning" : "success"} hint="KPI ≤ 1%" />
      </div>

      <Tabs defaultValue="content">
        <TabsList>
          <TabsTrigger value="content">Content audit</TabsTrigger>
          <TabsTrigger value="kpi">KPI breaches</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">What each email contains</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search emails…" className="pl-8" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-center">Unsubscribe</TableHead>
                    <TableHead className="text-center">Postal addr</TableHead>
                    <TableHead className="text-center">Subject ≤78</TableHead>
                    <TableHead className="text-center">No spam triggers</TableHead>
                    <TableHead className="text-center">Placeholders</TableHead>
                    <TableHead className="text-center">Issues</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.creative.id}>
                      <TableCell className="max-w-md">
                        <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                        <div className="text-sm line-clamp-1">{s.creative.subjectLine}</div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasUnsub)}>
                          {s.audit.hasUnsub ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasAddr)}>
                          {s.audit.hasAddr ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.subjectOk)}>{s.creative.subjectLine.length}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.noSpamTriggers)}>
                          {s.audit.noSpamTriggers ? "Clean" : "Trigger"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(false)}>{s.creative.placeholders.length}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {s.issueCount === 0
                          ? <Badge variant="outline" className="text-[color:var(--success)] border-[color:var(--success)]/30">Clean</Badge>
                          : <Badge variant="outline" className="text-destructive border-destructive/40">{s.issueCount}</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kpi" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Emails breaching KPI thresholds</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Delivery %</TableHead>
                    <TableHead className="text-right">Open %</TableHead>
                    <TableHead className="text-right">Click %</TableHead>
                    <TableHead className="text-right">Bounce %</TableHead>
                    <TableHead className="text-right">Unsub %</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Breaches</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {audited
                    .filter((s) => s.audit.deliveryBreach || s.audit.openBreach || s.audit.bounceBreach || s.audit.unsubBreach || s.compliance.riskLevel !== "Low Risk")
                    .sort((a, b) => b.issueCount - a.issueCount)
                    .map((s) => {
                      const breaches: string[] = [];
                      if (s.audit.deliveryBreach) breaches.push("Delivery");
                      if (s.audit.openBreach) breaches.push("Open");
                      if (s.audit.bounceBreach) breaches.push("Bounce");
                      if (s.audit.unsubBreach) breaches.push("Unsub");
                      return (
                        <TableRow key={s.creative.id}>
                          <TableCell className="max-w-md">
                            <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                            <div className="text-sm line-clamp-1">{s.creative.subjectLine}</div>
                          </TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.deliveryBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.deliveryRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.openBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.openRate)}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmtPct(s.clickRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.bounceBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.bounceRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.unsubBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.unsubRate)}</TableCell>
                          <TableCell>{riskBadge(s.compliance.riskLevel)}</TableCell>
                          <TableCell><Badge variant="outline" className={actionTone[s.riskAction]}>{s.riskAction}</Badge></TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {breaches.map((b) => (
                                <Badge key={b} variant="outline" className="text-destructive border-destructive/40 text-[10px]">
                                  <AlertTriangle className="h-3 w-3 mr-1" />{b}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ GOOGLE ADS ============
const GADS_KPI = { ctrMin: 0.015, qsMin: 6, conversionMin: 0.02 };
const GADS_RESTRICTED = /\b(guarantee|guaranteed|cure|miracle|risk[- ]?free|100%\s*safe|firearm|gun|ammo|weed|cbd|thc|gamble|casino)\b/i;
const GADS_TRIGGER = /\b(click here|free money|act now|urgent|last chance|exclusive deal)\b/i;

export function GoogleAdsRisk() {
  const stats = useMemo(() => getGoogleAdsStats(), []);
  const [q, setQ] = useState("");

  const audited = useMemo(() => {
    return stats.map((s) => {
      const allText = [...s.creative.headlines, ...s.creative.descriptions].join(" ");
      const headlinesOk = s.creative.headlines.length >= 3 && s.creative.headlines.every((h) => h.length <= 30);
      const descriptionsOk = s.creative.descriptions.every((d) => d.length <= 90);
      const httpsOk = /^https:\/\//i.test(s.creative.finalUrl);
      const noRestricted = !GADS_RESTRICTED.test(allText);
      const noTrigger = !GADS_TRIGGER.test(allText);
      const noExcessPunct = !/[!]{2,}|[?]{2,}/.test(allText);
      const ctrBreach = s.ctr < GADS_KPI.ctrMin;
      const qsBreach = s.qualityScore < GADS_KPI.qsMin;
      const convBreach = s.conversionRate < GADS_KPI.conversionMin;
      const disapproved = s.creative.status === "Disapproved";
      const issues =
        Number(!headlinesOk) + Number(!descriptionsOk) + Number(!httpsOk) + Number(!noRestricted) +
        Number(!noTrigger) + Number(!noExcessPunct) +
        Number(ctrBreach) + Number(qsBreach) + Number(convBreach) + Number(disapproved);
      return {
        ...s,
        audit: { headlinesOk, descriptionsOk, httpsOk, noRestricted, noTrigger, noExcessPunct, ctrBreach, qsBreach, convBreach, disapproved },
        issueCount: issues,
      };
    });
  }, [stats]);

  const filtered = audited.filter((s) =>
    !q ||
    s.creative.id.toLowerCase().includes(q.toLowerCase()) ||
    s.creative.headlines.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const flagged = audited.filter((s) => s.issueCount > 0);

  const totals = useMemo(() => {
    const imp = stats.reduce((a, b) => a + b.impressions, 0);
    const clicks = stats.reduce((a, b) => a + b.clicks, 0);
    const cost = stats.reduce((a, b) => a + b.cost, 0);
    const conv = stats.reduce((a, b) => a + b.conversions, 0);
    const disapproved = stats.filter((s) => s.creative.status === "Disapproved").length;
    return {
      ctr: imp ? clicks / imp : 0,
      cpc: clicks ? cost / clicks : 0,
      conversionRate: clicks ? conv / clicks : 0,
      disapprovalRate: stats.length ? disapproved / stats.length : 0,
    };
  }, [stats]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label="Flagged" value={String(flagged.length)} tone={flagged.length ? "warning" : "success"} hint={`of ${stats.length}`} />
        <KpiCard label="Avg CTR" value={fmtPct(totals.ctr)} tone={totals.ctr < GADS_KPI.ctrMin ? "warning" : "info"} hint="industry ~3%" />
        <KpiCard label="Avg CPC" value={`$${totals.cpc.toFixed(2)}`} tone="default" />
        <KpiCard label="Conv. rate" value={fmtPct(totals.conversionRate)} tone="info" hint="of clicks" />
        <KpiCard label="Disapproval %" value={fmtPct(totals.disapprovalRate)} tone={totals.disapprovalRate > 0 ? "warning" : "success"} />
      </div>

      <Tabs defaultValue="content">
        <TabsList>
          <TabsTrigger value="content">Content audit</TabsTrigger>
          <TabsTrigger value="kpi">KPI breaches</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">What each ad contains</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ads…" className="pl-8" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ad</TableHead>
                    <TableHead className="text-center">Headlines ≤30</TableHead>
                    <TableHead className="text-center">Desc ≤90</TableHead>
                    <TableHead className="text-center">HTTPS URL</TableHead>
                    <TableHead className="text-center">No restricted</TableHead>
                    <TableHead className="text-center">No triggers</TableHead>
                    <TableHead className="text-center">Issues</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.creative.id}>
                      <TableCell className="max-w-md">
                        <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                        <div className="text-sm line-clamp-1">{s.creative.headlines.join(" · ")}</div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.headlinesOk)}>
                          {s.audit.headlinesOk ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.descriptionsOk)}>
                          {s.audit.descriptionsOk ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.httpsOk)}>
                          {s.audit.httpsOk ? "HTTPS" : "HTTP"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.noRestricted)}>
                          {s.audit.noRestricted ? "Clean" : "Restricted"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.noTrigger)}>
                          {s.audit.noTrigger ? "Clean" : "Trigger"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {s.issueCount === 0
                          ? <Badge variant="outline" className="text-[color:var(--success)] border-[color:var(--success)]/30">Clean</Badge>
                          : <Badge variant="outline" className="text-destructive border-destructive/40">{s.issueCount}</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kpi" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Ads breaching KPI thresholds</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ad</TableHead>
                    <TableHead className="text-right">CTR</TableHead>
                    <TableHead className="text-right">CPC</TableHead>
                    <TableHead className="text-right">Conv %</TableHead>
                    <TableHead className="text-right">QS</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Breaches</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {audited
                    .filter((s) => s.audit.ctrBreach || s.audit.qsBreach || s.audit.convBreach || s.audit.disapproved || s.compliance.riskLevel !== "Low Risk")
                    .sort((a, b) => b.issueCount - a.issueCount)
                    .map((s) => {
                      const breaches: string[] = [];
                      if (s.audit.ctrBreach) breaches.push("CTR");
                      if (s.audit.qsBreach) breaches.push("Quality Score");
                      if (s.audit.convBreach) breaches.push("Conv. rate");
                      if (s.audit.disapproved) breaches.push("Disapproved");
                      return (
                        <TableRow key={s.creative.id}>
                          <TableCell className="max-w-md">
                            <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                            <div className="text-sm line-clamp-1">{s.creative.headlines.join(" · ")}</div>
                          </TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.ctrBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.ctr)}</TableCell>
                          <TableCell className="text-right tabular-nums">${s.cpc.toFixed(2)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.convBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.conversionRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.qsBreach ? "text-destructive font-medium" : ""}`}>{s.qualityScore}/10</TableCell>
                          <TableCell>{riskBadge(s.compliance.riskLevel)}</TableCell>
                          <TableCell><Badge variant="outline" className={actionTone[s.riskAction]}>{s.riskAction}</Badge></TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {breaches.map((b) => (
                                <Badge key={b} variant="outline" className="text-destructive border-destructive/40 text-[10px]">
                                  <AlertTriangle className="h-3 w-3 mr-1" />{b}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
