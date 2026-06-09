import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CheckCircle2, Plus, X } from "lucide-react";
import {
  getGoogleAdsStats, evaluateGoogleAdsCompliance,
  RISKY_PHRASES_BY_CHANNEL, type ChannelComplianceReport,
} from "@/products/creative/lib/multichannel";

const sevTone: Record<string, string> = {
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
  high: "border-destructive/30 bg-destructive/5 text-destructive",
  medium: "border-[color:var(--warning)]/40 bg-[color:var(--warning)]/15 text-[color:var(--warning-foreground)]",
  low: "border-border bg-muted text-muted-foreground",
};

const GADS_RULES = [
  { law: "Google Ads Policy", severity: "high", title: "Headlines ≤30 characters", description: "Each Responsive Search Ad headline must be 30 characters or fewer." },
  { law: "Google Ads Policy", severity: "high", title: "Descriptions ≤90 characters", description: "Each description line must be 90 characters or fewer." },
  { law: "Google Ads Policy", severity: "medium", title: "Minimum 3 headlines", description: "RSAs require at least 3 unique headlines (8-15 recommended for Ad Strength)." },
  { law: "Restricted Content", severity: "critical", title: "No restricted vocabulary", description: "No guarantees, health claims, firearms, gambling, or controlled substances." },
  { law: "Google Ads Policy", severity: "medium", title: "No unsupported superlatives", description: "'Best', '#1', 'top rated' require third-party verification." },
  { law: "Google Ads Policy", severity: "medium", title: "No trigger words", description: "Avoid 'click here', 'free money', 'act now', 'last chance' — reduces Ad Strength." },
  { law: "Destination", severity: "critical", title: "Final URL must be HTTPS", description: "Destination URL must use HTTPS for ad safety review." },
  { law: "Google Ads Policy", severity: "medium", title: "No excessive punctuation", description: "Repeated !! or ?? are disallowed in ad copy." },
];

function gradeColor(g: ChannelComplianceReport["grade"]) {
  return g === "A" || g === "B" ? "text-[color:var(--success)]"
    : g === "C" ? "text-[color:var(--warning-foreground)]" : "text-destructive";
}

export function GoogleAdsCompliance() {
  const [headlines, setHeadlines] = useState<string[]>(["Sell Your Home Fast", "Cash Offer in 24 Hours", "No Repairs, No Fees"]);
  const [descriptions, setDescriptions] = useState<string[]>(["Get a competitive cash offer with no obligation.", "Trusted by thousands of homeowners across the US."]);
  const [finalUrl, setFinalUrl] = useState("https://example.com/cash-offer");

  const report = useMemo(
    () => evaluateGoogleAdsCompliance({ headlines, descriptions, finalUrl }),
    [headlines, descriptions, finalUrl],
  );

  const stats = useMemo(() => getGoogleAdsStats(), []);
  const ranked = [...stats].sort((a, b) => b.compliance.score - a.compliance.score);

  const phraseMatches = useMemo(() => {
    const phrases = RISKY_PHRASES_BY_CHANNEL["Google Ads"];
    return stats.map((s) => {
      const hay = [...s.creative.headlines, ...s.creative.descriptions].join(" ");
      const hits = phrases.filter((p) => new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(hay));
      return { stat: s, hits };
    }).filter((m) => m.hits.length > 0);
  }, [stats]);

  function updateHeadline(i: number, v: string) {
    setHeadlines((h) => h.map((x, idx) => (idx === i ? v : x)));
  }
  function updateDescription(i: number, v: string) {
    setDescriptions((d) => d.map((x, idx) => (idx === i ? v : x)));
  }

  return (
    <Tabs defaultValue="checker" className="space-y-4">
      <TabsList>
        <TabsTrigger value="checker">Live checker</TabsTrigger>
        <TabsTrigger value="ranking">Ranked library</TabsTrigger>
        <TabsTrigger value="phrases">Risky phrases</TabsTrigger>
        <TabsTrigger value="rules">Rule reference</TabsTrigger>
      </TabsList>

      <TabsContent value="checker" className="mt-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Google Ads live checker — Policy + Destination</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Headlines (≤30 chars each)</Label>
              <div className="space-y-2 mt-1">
                {headlines.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <Input value={h} onChange={(e) => updateHeadline(i, e.target.value)} maxLength={60} />
                    <div className={`text-xs self-center tabular-nums w-12 ${h.length > 30 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {h.length}/30
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => setHeadlines(headlines.filter((_, idx) => idx !== i))}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setHeadlines([...headlines, ""])}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add headline
                </Button>
              </div>
            </div>
            <div>
              <Label>Descriptions (≤90 chars each)</Label>
              <div className="space-y-2 mt-1">
                {descriptions.map((d, i) => (
                  <div key={i} className="flex gap-2">
                    <Input value={d} onChange={(e) => updateDescription(i, e.target.value)} maxLength={180} />
                    <div className={`text-xs self-center tabular-nums w-12 ${d.length > 90 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {d.length}/90
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => setDescriptions(descriptions.filter((_, idx) => idx !== i))}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setDescriptions([...descriptions, ""])}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add description
                </Button>
              </div>
            </div>
            <div>
              <Label>Final URL</Label>
              <Input value={finalUrl} onChange={(e) => setFinalUrl(e.target.value)} placeholder="https://…" />
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Policy score</div>
                <div className={`text-5xl font-semibold tabular-nums ${gradeColor(report.grade)}`}>
                  {report.score}<span className="text-2xl text-muted-foreground">/100</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={gradeColor(report.grade)}>Grade {report.grade}</Badge>
                  <Badge variant="outline">{report.riskLevel}</Badge>
                </div>
                <Progress value={report.score} className="h-2" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Findings ({report.findings.length})</div>
                {report.findings.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-md border border-[color:var(--success)]/30 bg-[color:var(--success)]/10 p-3 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" /> No Google Ads policy violations detected.
                  </div>
                ) : report.findings.map((f, i) => (
                  <div key={i} className={`rounded-md border p-2.5 text-sm ${sevTone[f.severity]}`}>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span className="font-medium">{f.title}</span>
                      <Badge variant="outline" className="ml-auto text-[10px]">{f.law}</Badge>
                      <Badge variant="outline" className="text-[10px]">{f.severity}</Badge>
                    </div>
                    <div className="text-xs opacity-90 mt-1">{f.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="ranking" className="mt-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Google Ads library — ranked by compliance</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[70px]">Score</TableHead>
                  <TableHead className="w-[60px]">Grade</TableHead>
                  <TableHead>Campaign / Headlines</TableHead>
                  <TableHead className="w-[120px]">Risk</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((s) => (
                  <TableRow key={s.creative.id}>
                    <TableCell className="font-medium tabular-nums">{s.compliance.score}</TableCell>
                    <TableCell><Badge variant="outline" className={gradeColor(s.compliance.grade)}>{s.compliance.grade}</Badge></TableCell>
                    <TableCell>
                      <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                      <div className="text-sm truncate max-w-md">{s.creative.headlines.join(" · ")}</div>
                    </TableCell>
                    <TableCell><Badge variant="outline">{s.compliance.riskLevel}</Badge></TableCell>
                    <TableCell><Badge variant={s.creative.status === "Disapproved" ? "destructive" : "secondary"}>{s.creative.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="phrases" className="mt-4 space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Google Ads risky-phrase dictionary</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {RISKY_PHRASES_BY_CHANNEL["Google Ads"].map((p) => (
              <Badge key={p} variant="outline" className="text-destructive border-destructive/30">{p}</Badge>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Ads containing risky phrases ({phraseMatches.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Ad</TableHead>
                <TableHead>Phrases matched</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {phraseMatches.slice(0, 30).map((m) => (
                  <TableRow key={m.stat.creative.id}>
                    <TableCell className="max-w-md">
                      <div className="text-xs text-muted-foreground">{m.stat.creative.id} · {m.stat.creative.campaign}</div>
                      <div className="text-sm line-clamp-2">{m.stat.creative.headlines.join(" · ")}</div>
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
      </TabsContent>

      <TabsContent value="rules" className="mt-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Google Ads rule reference</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[160px]">Law</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead className="w-[110px]">Severity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {GADS_RULES.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell><Badge variant="outline">{r.law}</Badge></TableCell>
                    <TableCell>
                      <div className="font-medium">{r.title}</div>
                      <div className="text-xs text-muted-foreground">{r.description}</div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className={sevTone[r.severity]}>{r.severity}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
