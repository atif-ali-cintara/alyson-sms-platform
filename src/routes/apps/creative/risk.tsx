import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { KpiCard } from "@/products/creative/components/kpi-card";
import {
  getCreativeStats, fmtNum, fmtPct, DROPS, METRICS,
} from "@/products/creative/lib/mock-data";
import { ShieldAlert, CheckCircle2, XCircle, AlertTriangle, Search } from "lucide-react";

import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { EmailRisk, GoogleAdsRisk } from "@/products/creative/components/channel/channel-risk";

export const Route = createFileRoute("/apps/creative/risk")({
  head: () => ({ meta: [{ title: "Creative Risk Monitoring" }] }),
  component: RiskMultiChannel,
});

function RiskMultiChannel() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Creative Risk Monitoring</h1>
          <p className="text-sm text-muted-foreground">Per-channel content audit, KPI breaches and risk actions across SMS, Email and Google Ads.</p>
        </div>
      </div>
      <ChannelTabs sms={<Risk />} email={<EmailRisk />} gads={<GoogleAdsRisk />} />
    </div>
  );
}

// KPI thresholds — anything above is flagged
const KPI = {
  websiteUnsub: 0.012, // 1.2%
  totalUnsub: 0.02, // 2.0%
  hardBounce: 0.015,
  softBounce: 0.03,
  deliveryMin: 0.9,
};

function tone(bad: boolean) {
  return bad
    ? "text-destructive border-destructive/40 bg-destructive/10"
    : "text-[color:var(--success)] border-[color:var(--success)]/30 bg-[color:var(--success)]/10";
}

function Risk() {
  const stats = useMemo(() => getCreativeStats(), []);
  const [q, setQ] = useState("");

  // Per-creative bounce aggregates
  const bouncesByCreative = useMemo(() => {
    const map = new Map<string, { hard: number; soft: number; sends: number }>();
    for (const d of DROPS) {
      const m = METRICS.find((x) => x.dropId === d.dropId);
      if (!m) continue;
      const cur = map.get(d.creativeId) ?? { hard: 0, soft: 0, sends: 0 };
      cur.hard += m.hardBounce;
      cur.soft += m.softBounce;
      cur.sends += d.sends;
      map.set(d.creativeId, cur);
    }
    return map;
  }, []);

  // Per-creative content audit
  const audited = useMemo(() => {
    return stats.map((s) => {
      const text = s.creative.text;
      const hasOptOut = /\b(stop|end|cancel|unsubscribe|opt[\s-]?out|quit)\b/i.test(text);
      const hasLink = /#customField1#|#link#|https?:\/\//i.test(text);
      const hasPlaceholder = /#[a-zA-Z0-9_]+#/.test(text);
      const hasSenderId = /(^|\b)(alyson|ardexa|revx|hl|cc|fluxa|trusted|fidelity|simple sale|united home)/i.test(text);
      const billingOk = s.creative.smsBillingRisk === "1X Safe";
      const b = bouncesByCreative.get(s.creative.id) ?? { hard: 0, soft: 0, sends: 0 };
      const hardRate = b.sends > 0 ? b.hard / b.sends : 0;
      const softRate = b.sends > 0 ? b.soft / b.sends : 0;
      const websiteUnsubBreach = (s.websiteUnsubRate ?? 0) > KPI.websiteUnsub;
      const totalUnsubBreach = (s.totalKnownUnsubRate ?? 0) > KPI.totalUnsub;
      const hardBounceBreach = hardRate > KPI.hardBounce;
      const softBounceBreach = softRate > KPI.softBounce;
      const deliveryBreach = (s.deliveryRate ?? 1) < KPI.deliveryMin;
      const issues =
        Number(!hasOptOut) + Number(!hasLink) + Number(!billingOk) +
        Number(websiteUnsubBreach) + Number(totalUnsubBreach) +
        Number(hardBounceBreach) + Number(softBounceBreach) + Number(deliveryBreach);
      return {
        ...s,
        audit: {
          hasOptOut, hasLink, hasPlaceholder, hasSenderId, billingOk,
          hardRate, softRate,
          websiteUnsubBreach, totalUnsubBreach, hardBounceBreach, softBounceBreach, deliveryBreach,
        },
        issueCount: issues,
      };
    });
  }, [stats, bouncesByCreative]);

  const filtered = audited.filter((s) =>
    !q || s.creative.id.toLowerCase().includes(q.toLowerCase()) || s.creative.text.toLowerCase().includes(q.toLowerCase()),
  );
  const flagged = audited.filter((s) => s.issueCount > 0);

  const totals = useMemo(() => {
    const totalDelivered = DROPS.reduce((a, b) => a + b.delivered, 0);
    const totalSends = DROPS.reduce((a, b) => a + b.sends, 0);
    const totalWebsiteUnsubs = METRICS.reduce((a, b) => a + b.websiteUnsubs, 0);
    const totalHard = METRICS.reduce((a, b) => a + b.hardBounce, 0);
    const totalSoft = METRICS.reduce((a, b) => a + b.softBounce, 0);
    return {
      deliveryRate: totalSends ? totalDelivered / totalSends : 0,
      websiteUnsubRate: totalDelivered ? totalWebsiteUnsubs / totalDelivered : 0,
      hardBounceRate: totalSends ? totalHard / totalSends : 0,
      softBounceRate: totalSends ? totalSoft / totalSends : 0,
    };
  }, []);

  return (
    <div className="space-y-4">


      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label="Flagged creatives" value={String(flagged.length)} hint={`of ${audited.length}`} tone={flagged.length ? "warning" : "success"} />
        <KpiCard label="Delivery rate" value={fmtPct(totals.deliveryRate)} tone={totals.deliveryRate < KPI.deliveryMin ? "warning" : "success"} hint={`target ≥ ${Math.round(KPI.deliveryMin * 100)}%`} />
        <KpiCard label="Website unsub %" value={fmtPct(totals.websiteUnsubRate)} tone={totals.websiteUnsubRate > KPI.websiteUnsub ? "warning" : "success"} hint={`KPI ≤ ${(KPI.websiteUnsub * 100).toFixed(1)}%`} />
        <KpiCard label="Hard bounce %" value={fmtPct(totals.hardBounceRate)} tone={totals.hardBounceRate > KPI.hardBounce ? "warning" : "success"} hint={`KPI ≤ ${(KPI.hardBounce * 100).toFixed(1)}%`} />
        <KpiCard label="Soft bounce %" value={fmtPct(totals.softBounceRate)} tone={totals.softBounceRate > KPI.softBounce ? "warning" : "success"} hint={`KPI ≤ ${(KPI.softBounce * 100).toFixed(1)}%`} />
      </div>

      <Tabs defaultValue="content">
        <TabsList>
          <TabsTrigger value="content">Content audit</TabsTrigger>
          <TabsTrigger value="kpi">KPI breaches</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">What each creative contains</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search creatives…" className="pl-8" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Creative</TableHead>
                    <TableHead className="text-center">Opt-out</TableHead>
                    <TableHead className="text-center">Link</TableHead>
                    <TableHead className="text-center">Placeholders</TableHead>
                    <TableHead className="text-center">Sender ID</TableHead>
                    <TableHead className="text-center">SMS units</TableHead>
                    <TableHead className="text-center">Issues</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.slice(0, 60).map((s) => (
                    <TableRow key={s.creative.id}>
                      <TableCell className="max-w-md">
                        <div className="text-xs text-muted-foreground">{s.creative.id} · #{s.creative.sendStage} · {s.creative.angle}</div>
                        <div className="text-sm line-clamp-2">{s.creative.text}</div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasOptOut)}>
                          {s.audit.hasOptOut ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasLink)}>
                          {s.audit.hasLink ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasPlaceholder)}>
                          {s.creative.placeholders.length}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.hasSenderId)}>
                          {s.audit.hasSenderId ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={tone(!s.audit.billingOk)}>
                          {s.creative.smsBillingRisk}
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
            <CardHeader><CardTitle className="text-base">Creatives breaching KPI thresholds</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Creative</TableHead>
                    <TableHead className="text-right">Delivered</TableHead>
                    <TableHead className="text-right">Delivery %</TableHead>
                    <TableHead className="text-right">Hard bounce %</TableHead>
                    <TableHead className="text-right">Soft bounce %</TableHead>
                    <TableHead className="text-right">Site unsub %</TableHead>
                    <TableHead className="text-right">Total unsub %</TableHead>
                    <TableHead>Breaches</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {audited
                    .filter((s) => s.audit.websiteUnsubBreach || s.audit.totalUnsubBreach || s.audit.hardBounceBreach || s.audit.softBounceBreach || s.audit.deliveryBreach)
                    .sort((a, b) => b.issueCount - a.issueCount)
                    .slice(0, 40)
                    .map((s) => {
                      const breaches: string[] = [];
                      if (s.audit.deliveryBreach) breaches.push("Delivery");
                      if (s.audit.hardBounceBreach) breaches.push("Hard bounce");
                      if (s.audit.softBounceBreach) breaches.push("Soft bounce");
                      if (s.audit.websiteUnsubBreach) breaches.push("Site unsub");
                      if (s.audit.totalUnsubBreach) breaches.push("Total unsub");
                      return (
                        <TableRow key={s.creative.id}>
                          <TableCell className="max-w-md">
                            <div className="text-xs text-muted-foreground">{s.creative.id} · #{s.creative.sendStage}</div>
                            <div className="text-sm line-clamp-1">{s.creative.text}</div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{fmtNum(s.delivered)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.deliveryBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.deliveryRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.hardBounceBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.audit.hardRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.softBounceBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.audit.softRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.websiteUnsubBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.websiteUnsubRate)}</TableCell>
                          <TableCell className={`text-right tabular-nums ${s.audit.totalUnsubBreach ? "text-destructive font-medium" : ""}`}>{fmtPct(s.totalKnownUnsubRate)}</TableCell>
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
