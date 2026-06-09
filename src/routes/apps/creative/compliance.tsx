import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Scale, ShieldCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  evaluateCompliance, RULES, SEVERITY_LABEL,
  type Severity, type ComplianceReport,
} from "@/products/creative/lib/compliance";
import { CREATIVES, BRANDS } from "@/products/creative/lib/mock-data";

import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { EmailCompliance } from "@/products/creative/components/channel/email-compliance";
import { GoogleAdsCompliance } from "@/products/creative/components/channel/gads-compliance";

export const Route = createFileRoute("/apps/creative/compliance")({
  head: () => ({ meta: [
    { title: "Compliance — Alyson" },
    { name: "description", content: "Channel-specific compliance: TCPA/CTIA/10DLC (SMS), CAN-SPAM/CASL (Email), Google Ads policy." },
  ] }),
  component: ComplianceMultiChannel,
});

function ComplianceMultiChannel() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Scale className="h-5 w-5 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Compliance</h1>
          <p className="text-sm text-muted-foreground">Channel-specific rule sets, live checkers, ranked libraries and risky-phrase dictionaries.</p>
        </div>
      </div>
      <ChannelTabs
        sms={<CompliancePage />}
        email={<EmailCompliance />}
        gads={<GoogleAdsCompliance />}
      />
    </div>
  );
}

const sevColor: Record<Severity, string> = {
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
  high: "border-destructive/30 bg-destructive/5 text-destructive",
  medium: "border-[color:var(--warning)]/40 bg-[color:var(--warning)]/15 text-[color:var(--warning-foreground)]",
  low: "border-border bg-muted text-muted-foreground",
  info: "border-border bg-muted text-muted-foreground",
};

function gradeColor(g: ComplianceReport["grade"]) {
  return g === "A" || g === "B" ? "text-[color:var(--success)]"
    : g === "C" ? "text-[color:var(--warning-foreground)]" : "text-destructive";
}

function CompliancePage() {
  const [text, setText] = useState("Hi #firstname#, cash offers are trending in #location#. See yours: #customField1# Reply STOP to opt out. HELP for help.");
  const [brand, setBrand] = useState<string>(BRANDS[0]);
  const [stage, setStage] = useState("1");

  const report = useMemo(
    () => evaluateCompliance(text, { brand: brand as any, sendStage: Number(stage) as 1 | 2 | 3 | 4 }),
    [text, brand, stage],
  );

  const ranked = useMemo(() => {
    return CREATIVES.map((c) => {
      const r = evaluateCompliance(c.text, c);
      return { creative: c, report: r };
    }).sort((a, b) => b.report.score - a.report.score);
  }, []);

  const passRate = Math.round((ranked.filter((r) => r.report.score >= 75).length / ranked.length) * 100);
  const criticalCount = ranked.reduce((acc, r) => acc + r.report.findings.filter((f) => f.severity === "critical").length, 0);

  return (
    <div className="space-y-5">


      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Library size</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{ranked.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">≥ B grade</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{passRate}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Critical findings</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums text-destructive">{criticalCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Rules evaluated</div>
            <div className="text-2xl font-semibold mt-1 tabular-nums">{RULES.length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="checker">
        <TabsList>
          <TabsTrigger value="checker">Live checker</TabsTrigger>
          <TabsTrigger value="ranking">Ranked library</TabsTrigger>
          <TabsTrigger value="phrases">Risky phrases</TabsTrigger>
          <TabsTrigger value="rules">Rule reference</TabsTrigger>
        </TabsList>

        <TabsContent value="checker" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Score a draft</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <Label>Message body</Label>
                  <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
                </div>
                <div className="space-y-3">
                  <div>
                    <Label>Brand</Label>
                    <Select value={brand} onValueChange={setBrand}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Send #</Label>
                    <Select value={stage} onValueChange={setStage}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{[1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>Send #{n}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1 space-y-2">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Compliance score</div>
                  <div className={`text-5xl font-semibold tabular-nums ${gradeColor(report.grade)}`}>{report.score}<span className="text-2xl text-muted-foreground">/100</span></div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={gradeColor(report.grade)}>Grade {report.grade}</Badge>
                    <span className="text-xs text-muted-foreground">{report.passed}/{report.total} rules passed</span>
                  </div>
                  <Progress value={report.score} className="h-2" />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Findings ({report.findings.length})</div>
                  {report.findings.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-md border border-[color:var(--success)]/30 bg-[color:var(--success)]/10 p-3 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" />
                      No violations detected against the current rule set.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {report.findings.map((f) => (
                        <div key={f.ruleId} className={`rounded-md border p-3 text-sm ${sevColor[f.severity]}`}>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span className="font-medium">{f.title}</span>
                            <Badge variant="outline" className="ml-auto text-[10px]">{f.law}</Badge>
                            <Badge variant="outline" className="text-[10px]">{SEVERITY_LABEL[f.severity]}</Badge>
                          </div>
                          <div className="mt-1 text-xs opacity-90">{f.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" disabled>Send to AI Generator</Button>
                <Button disabled><ShieldCheck className="h-4 w-4 mr-1" /> Request approval</Button>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Carrier / platform filter risk</div>
                  <Badge variant="outline" className={
                    report.carrierRisk === "Critical" ? "text-destructive border-destructive/40" :
                    report.carrierRisk === "High" ? "text-destructive border-destructive/30" :
                    report.carrierRisk === "Medium" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40" :
                    "text-[color:var(--success)] border-[color:var(--success)]/30"
                  }>{report.carrierRisk}</Badge>
                </div>
                {report.riskyWords.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No risky words or phrases detected.</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.riskyWords.map((h, i) => (
                      <Badge key={i} variant="outline" className="text-[11px]" title={h.category}>
                        {h.phrase} <span className="ml-1 opacity-60">· {h.category}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ranking" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Library ranked by compliance score</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">Score</TableHead>
                    <TableHead className="w-[70px]">Grade</TableHead>
                    <TableHead>Creative</TableHead>
                    <TableHead className="w-[100px]">Send</TableHead>
                    <TableHead className="w-[120px]">Critical</TableHead>
                    <TableHead className="w-[120px]">High</TableHead>
                    <TableHead className="w-[140px]">Carrier risk</TableHead>
                    <TableHead>Risky words</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ranked.slice(0, 30).map(({ creative, report }) => {
                    const crit = report.findings.filter((f) => f.severity === "critical").length;
                    const high = report.findings.filter((f) => f.severity === "high").length;
                    const carrierTone = report.carrierRisk === "Critical" ? "text-destructive border-destructive/40" :
                      report.carrierRisk === "High" ? "text-destructive border-destructive/30" :
                      report.carrierRisk === "Medium" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40" :
                      "text-[color:var(--success)] border-[color:var(--success)]/30";
                    return (
                      <TableRow key={creative.id}>
                        <TableCell className="font-medium tabular-nums">{report.score}</TableCell>
                        <TableCell><Badge variant="outline" className={gradeColor(report.grade)}>{report.grade}</Badge></TableCell>
                        <TableCell className="max-w-[420px]">
                          <div className="text-xs text-muted-foreground">{creative.id} · {creative.angle}</div>
                          <div className="text-sm truncate">{creative.text}</div>
                        </TableCell>
                        <TableCell>#{creative.sendStage}</TableCell>
                        <TableCell>{crit ? <Badge variant="outline" className="text-destructive border-destructive/40">{crit}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>{high ? <Badge variant="outline" className="text-destructive border-destructive/30">{high}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell><Badge variant="outline" className={carrierTone}>{report.carrierRisk}</Badge></TableCell>
                        <TableCell className="max-w-[260px]">
                          {report.riskyWords.length === 0 ? <span className="text-muted-foreground text-xs">—</span> : (
                            <div className="flex flex-wrap gap-1">
                              {report.riskyWords.slice(0, 4).map((h, i) => (
                                <Badge key={i} variant="outline" className="text-[10px]" title={h.category}>{h.phrase}</Badge>
                              ))}
                              {report.riskyWords.length > 4 && <span className="text-[10px] text-muted-foreground">+{report.riskyWords.length - 4}</span>}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="phrases" className="mt-4">
          <RiskyPhrasesPanel />
        </TabsContent>

        <TabsContent value="rules" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Rule reference</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[90px]">Law</TableHead>
                    <TableHead>Rule</TableHead>
                    <TableHead className="w-[110px]">Severity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {RULES.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell><Badge variant="outline">{r.law}</Badge></TableCell>
                      <TableCell>
                        <div className="font-medium">{r.title}</div>
                        <div className="text-xs text-muted-foreground">{r.description}</div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className={sevColor[r.severity]}>{SEVERITY_LABEL[r.severity]}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const DEFAULT_RISKY = [
  "guaranteed", "buyer for your exact home", "act now", "limited time",
  "expires today", "100% cash", "no obligation guaranteed", "free money",
  "risk free", "click here now", "winner",
];

function RiskyPhrasesPanel() {
  const [risky, setRisky] = useState<string[]>(DEFAULT_RISKY);
  const [newPhrase, setNewPhrase] = useState("");

  const matches = useMemo(() => {
    return CREATIVES.map((c) => {
      const hits = risky.filter((p) => new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(c.text));
      return { creative: c, hits };
    }).filter((m) => m.hits.length > 0);
  }, [risky]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Risky phrase dictionary</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Add risky phrase…" value={newPhrase} onChange={(e) => setNewPhrase(e.target.value)} />
            <Button onClick={() => { if (newPhrase.trim()) { setRisky([...risky, newPhrase.trim()]); setNewPhrase(""); } }}>Add</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {risky.map((p) => (
              <Badge key={p} variant="outline" className="gap-1">
                {p}
                <button onClick={() => setRisky(risky.filter((r) => r !== p))} className="ml-1 text-muted-foreground hover:text-destructive">×</button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Creatives containing risky phrases ({matches.length})</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Creative</TableHead>
              <TableHead>Phrases matched</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {matches.slice(0, 30).map((m) => (
                <TableRow key={m.creative.id}>
                  <TableCell className="max-w-md">
                    <div className="text-xs text-muted-foreground">{m.creative.id} · #{m.creative.sendStage}</div>
                    <div className="text-sm line-clamp-2">{m.creative.text}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {m.hits.map((h) => (
                        <Badge key={h} variant="outline" className="text-destructive border-destructive/40 text-[10px]">{h}</Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
