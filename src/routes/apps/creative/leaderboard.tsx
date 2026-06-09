import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ChevronDown, Download, ShieldCheck, AlertTriangle, Sparkles } from "lucide-react";
import { RiskBadge, RecommendationBadge } from "@/products/creative/components/risk-badge";
import {
  getCreativeStats, fmtMoney, fmtNum, fmtPct, fmtRpm,
  PLATFORMS, ACCOUNTS, OFFER_TYPES, type ComplianceRisk,
} from "@/products/creative/lib/mock-data";
import { toast } from "sonner";

import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { EmailLeaderboard, GoogleAdsLeaderboard } from "@/products/creative/components/channel/channel-leaderboard";

export const Route = createFileRoute("/apps/creative/leaderboard")({
  head: () => ({ meta: [{ title: "Creative Leaderboard" }] }),
  component: LeaderboardMultiChannel,
});

function LeaderboardMultiChannel() {
  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Creative Leaderboard</h1>
        <p className="text-sm text-muted-foreground">Channel-specific rankings with composite scoring per channel.</p>
      </div>
      <ChannelTabs sms={<Leaderboard />} email={<EmailLeaderboard />} gads={<GoogleAdsLeaderboard />} />
    </div>
  );
}

const complianceColor: Record<ComplianceRisk, string> = {
  "Low Risk": "border-[color:var(--success)]/40 bg-[color:var(--success)]/10 text-[color:var(--success)]",
  "Medium Risk": "border-[color:var(--warning)]/40 bg-[color:var(--warning)]/15 text-[color:var(--warning-foreground)]",
  "High Risk": "border-destructive/40 bg-destructive/10 text-destructive",
  "Critical": "border-destructive/60 bg-destructive/20 text-destructive",
};

function Leaderboard() {
  const stats = useMemo(() => getCreativeStats(), []);
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("all");
  const [account, setAccount] = useState("all");
  const [offer, setOffer] = useState("all");
  const [sendStage, setSendStage] = useState("all");
  const [complianceFilter, setComplianceFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState("composite");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const sortAccessors: Record<string, (s: ReturnType<typeof getCreativeStats>[number]) => number> = {
    composite: (s) => s.compositeScore ?? -Infinity,
    rpm: (s) => s.rpm ?? -Infinity,
    revenue: (s) => s.revenue,
    delivered: (s) => s.delivered,
    leadRate: (s) => s.leadRate ?? -Infinity,
    gaCtr: (s) => s.gaCtr ?? -Infinity,
    websiteUnsubRate: (s) => s.websiteUnsubRate ?? -Infinity,
    totalKnownUnsubRate: (s) => s.totalKnownUnsubRate ?? -Infinity,
    deliveryRate: (s) => s.deliveryRate ?? -Infinity,
    roas: (s) => s.roas ?? -Infinity,
    tcpa: (s) => s.compliance.score,
    cost: (s) => s.cost,
    cpl: (s) => s.cpl ?? -Infinity,
    sendStage: (s) => s.creative.sendStage,
  };

  const rows = useMemo(() => {
    const accessor = sortAccessors[sortBy] ?? sortAccessors.composite;
    const dir = sortDir === "desc" ? -1 : 1;
    return stats
      .filter((s) => (sendStage === "all" || s.creative.sendStage === Number(sendStage)))
      .filter((s) => (offer === "all" || s.creative.offerType === offer))
      .filter((s) => (complianceFilter === "all" || s.complianceRisk === complianceFilter))
      .filter((s) => q === "" || s.creative.text.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (accessor(a) - accessor(b)) * dir);
  }, [stats, q, offer, sendStage, complianceFilter, sortBy, sortDir]);

  const exportCsv = () => {
    const header = ["Rank","Creative ID","Send #","Brand","Offer","Delivered","Revenue","RPM","Lead Rate","GA CTR","Website Unsub %","Risk","Compliance Score","Compliance Risk","Composite","Recommendation"];
    const lines = rows.map((s, i) => [
      i + 1, s.creative.id, s.creative.sendStage, s.creative.brand, s.creative.offerType,
      s.delivered, s.revenue.toFixed(2), s.rpm?.toFixed(2) ?? "Unavailable",
      s.leadRate ? (s.leadRate * 100).toFixed(2) + "%" : "—",
      s.gaCtr ? (s.gaCtr * 100).toFixed(2) + "%" : "—",
      s.websiteUnsubRate ? (s.websiteUnsubRate * 100).toFixed(2) + "%" : "—",
      s.risk, s.compliance.score, s.complianceRisk,
      s.compositeScore?.toFixed(1) ?? "—",
      s.recommendation,
    ].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "leaderboard.csv"; a.click();
    toast.success("Leaderboard exported");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={exportCsv} variant="outline" size="sm"><Download className="h-4 w-4 mr-1" /> Export CSV</Button>
      </div>


      <Card>
        <CardContent className="p-4 flex flex-wrap gap-2">
          <Input placeholder="Search creative text…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select value={sendStage} onValueChange={setSendStage}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sends</SelectItem>
              {[1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>Send #{n}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={offer} onValueChange={setOffer}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All offers</SelectItem>
              {OFFER_TYPES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={account} onValueChange={setAccount}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              {ACCOUNTS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={complianceFilter} onValueChange={setComplianceFilter}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All risk levels</SelectItem>
              <SelectItem value="Low Risk">Low Risk</SelectItem>
              <SelectItem value="Medium Risk">Medium Risk</SelectItem>
              <SelectItem value="High Risk">High Risk</SelectItem>
              <SelectItem value="Critical">Critical</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto flex gap-2">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Sort by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="composite">Sort: Composite Score</SelectItem>
                <SelectItem value="tcpa">Sort: TCPA Score</SelectItem>
                <SelectItem value="rpm">Sort: RPM</SelectItem>
                <SelectItem value="revenue">Sort: Revenue</SelectItem>
                <SelectItem value="delivered">Sort: Delivered</SelectItem>
                <SelectItem value="leadRate">Sort: Lead Rate</SelectItem>
                <SelectItem value="gaCtr">Sort: GA CTR</SelectItem>
                <SelectItem value="websiteUnsubRate">Sort: Site Unsub %</SelectItem>
                <SelectItem value="totalKnownUnsubRate">Sort: Total Unsub %</SelectItem>
                <SelectItem value="deliveryRate">Sort: Delivery %</SelectItem>
                <SelectItem value="roas">Sort: ROAS</SelectItem>
                <SelectItem value="cost">Sort: Cost</SelectItem>
                <SelectItem value="cpl">Sort: CPL</SelectItem>
                <SelectItem value="sendStage">Sort: Send Stage</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortDir} onValueChange={(v) => setSortDir(v as "asc" | "desc")}>
              <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">High → Low</SelectItem>
                <SelectItem value="asc">Low → High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{rows.length} creatives</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <TooltipProvider delayDuration={150}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead className="min-w-[260px]">Creative</TableHead>
                <TableHead>Send</TableHead>
                <TableHead>Offer</TableHead>
                <TableHead className="text-right">Delivered</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">RPM</TableHead>
                <TableHead className="text-right">Lead %</TableHead>
                <TableHead className="text-right">GA CTR</TableHead>
                <TableHead className="text-right">Site Unsub %</TableHead>
                <TableHead className="text-right">Total Unsub %</TableHead>
                <TableHead className="text-right">Delivery %</TableHead>
                <TableHead className="text-right">ROAS</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Compliance</TableHead>
                <TableHead className="text-right">TCPA</TableHead>
                <TableHead className="text-right">Composite</TableHead>
                <TableHead>Recommendation</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s, i) => (
                <Collapsible key={s.creative.id} open={openId === s.creative.id} onOpenChange={(o) => setOpenId(o ? s.creative.id : null)} asChild>
                  <>
                    <TableRow className="cursor-pointer hover:bg-muted/30">
                      <TableCell className="font-medium">{i + 1}</TableCell>
                      <TableCell>
                        <div className="font-medium text-sm line-clamp-2">{s.creative.text}</div>
                        <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.brand}</div>
                      </TableCell>
                      <TableCell><Badge variant="secondary">#{s.creative.sendStage}</Badge></TableCell>
                      <TableCell><span className="text-xs">{s.creative.offerType}</span></TableCell>
                      <TableCell className="text-right tabular-nums">{fmtNum(s.delivered)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtMoney(s.revenue)}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{fmtRpm(s.rpm)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(s.leadRate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(s.gaCtr)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(s.websiteUnsubRate)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {s.platformCoverage === "Missing"
                          ? <Badge variant="outline" className="text-muted-foreground">Partial</Badge>
                          : fmtPct(s.totalKnownUnsubRate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(s.deliveryRate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.roas ? `${s.roas.toFixed(2)}x` : "—"}</TableCell>
                      <TableCell><RiskBadge level={s.risk} /></TableCell>
                      <TableCell>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center gap-1.5 cursor-help">
                              <Badge variant="outline" className={complianceColor[s.complianceRisk]}>
                                {s.complianceRisk === "Low Risk" ? <ShieldCheck className="h-3 w-3 mr-1" /> : <AlertTriangle className="h-3 w-3 mr-1" />}
                                {s.complianceRisk}
                              </Badge>
                              <span className="text-xs text-muted-foreground tabular-nums">{s.compliance.score}</span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-sm">
                            <div className="font-medium mb-1">Compliance grade {s.compliance.grade} · {s.compliance.score}/100</div>
                            {s.compliance.findings.length === 0 ? (
                              <div className="text-xs">No violations detected.</div>
                            ) : (
                              <ul className="text-xs space-y-1">
                                {s.compliance.findings.map((f) => (
                                  <li key={f.ruleId}>
                                    <span className="font-medium">[{f.law}] {f.title}</span> — {f.message}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className={
                          s.compliance.score >= 85 ? "text-[color:var(--success)] font-medium"
                          : s.compliance.score >= 60 ? "text-[color:var(--warning-foreground)] font-medium"
                          : "text-destructive font-medium"
                        }>
                          {s.compliance.score}
                        </span>
                        <span className="text-xs text-muted-foreground"> /{s.compliance.grade}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {s.compositeScore != null ? s.compositeScore.toFixed(0) : "—"}
                      </TableCell>
                      <TableCell><RecommendationBadge rec={s.recommendation} /></TableCell>
                      <TableCell>
                        <CollapsibleTrigger asChild>
                          <Button size="icon" variant="ghost"><ChevronDown className="h-4 w-4" /></Button>
                        </CollapsibleTrigger>
                      </TableCell>
                    </TableRow>
                    <CollapsibleContent asChild>
                      <TableRow className="bg-muted/20">
                        <TableCell colSpan={19}>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-2">
                            <div>
                              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Full creative</div>
                              <div className="text-sm">{s.creative.text}</div>
                              <div className="mt-2 text-xs text-muted-foreground">
                                {s.creative.characterCount} chars · est. {s.creative.estimatedExpandedLength} expanded · {s.creative.smsBillingRisk}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Coverage &amp; cost</div>
                              <div className="text-sm">Platform unsub coverage: <strong>{s.platformCoverage}</strong></div>
                              <div className="text-sm">Website unsubs: {fmtNum(s.websiteUnsubs)} ({fmtPct(s.websiteUnsubRate)})</div>
                              <div className="text-sm">Cost: {fmtMoney(s.cost)} · CPL: {fmtMoney(s.cpl)}</div>
                              <div className="mt-2 text-xs uppercase tracking-wide text-muted-foreground mb-1">Why this recommendation</div>
                              <div className="text-sm">{s.reason}</div>
                            </div>
                            <div>
                              <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1 flex items-center gap-1">
                                <Sparkles className="h-3 w-3" /> AI insights — top 3 actions
                              </div>
                              <ol className="text-sm list-decimal list-inside space-y-1">
                                {s.topActions.map((a, idx) => <li key={idx}>{a}</li>)}
                              </ol>
                              {s.compliance.findings.length > 0 && (
                                <div className="mt-3">
                                  <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Compliance findings</div>
                                  <ul className="text-xs space-y-1">
                                    {s.compliance.findings.map((f) => (
                                      <li key={f.ruleId}><span className="font-medium">[{f.law}] {f.title}</span> — {f.message}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    </CollapsibleContent>
                  </>
                </Collapsible>
              ))}
            </TableBody>
          </Table>
          </TooltipProvider>
        </CardContent>
      </Card>
    </div>
  );
}
