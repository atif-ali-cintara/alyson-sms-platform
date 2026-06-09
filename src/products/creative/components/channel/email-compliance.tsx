import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  EMAIL_CREATIVES, getEmailStats, evaluateEmailCompliance,
  RISKY_PHRASES_BY_CHANNEL, type ChannelComplianceReport,
} from "@/products/creative/lib/multichannel";

const sevTone: Record<string, string> = {
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
  high: "border-destructive/30 bg-destructive/5 text-destructive",
  medium: "border-[color:var(--warning)]/40 bg-[color:var(--warning)]/15 text-[color:var(--warning-foreground)]",
  low: "border-border bg-muted text-muted-foreground",
};

const EMAIL_RULES = [
  { law: "CAN-SPAM", severity: "critical", title: "Unsubscribe link present", description: "Every commercial email must include a clear, functional unsubscribe mechanism." },
  { law: "CAN-SPAM", severity: "high", title: "Physical postal address", description: "Sender's valid physical postal address must be included in the email body." },
  { law: "CAN-SPAM", severity: "high", title: "No deceptive subject prefix", description: "Re:/Fwd: in marketing subject lines is misleading and prohibited." },
  { law: "CAN-SPAM", severity: "medium", title: "No spam triggers in subject", description: "Avoid 'free', 'win', 'urgent', 'guaranteed', '!!!', '$$' in subject lines." },
  { law: "CASL", severity: "high", title: "Opt-out language available", description: "Canadian Anti-Spam Legislation requires functional opt-out for 60 days." },
  { law: "CASL", severity: "medium", title: "No ALL CAPS subjects", description: "All-caps subject lines trigger CASL spam heuristics." },
  { law: "Best practice", severity: "low", title: "Subject length ≤78 chars", description: "Inbox preview truncates subject around 60 characters." },
  { law: "Best practice", severity: "low", title: "Descriptive link text", description: "Avoid generic 'click here'; use descriptive anchor text." },
];

function gradeColor(g: ChannelComplianceReport["grade"]) {
  return g === "A" || g === "B" ? "text-[color:var(--success)]"
    : g === "C" ? "text-[color:var(--warning-foreground)]" : "text-destructive";
}

export function EmailCompliance() {
  const [subject, setSubject] = useState("{{first_name}}, your home value is up in {{city}}");
  const [preheader, setPreheader] = useState("See your updated cash offer in 60 seconds.");
  const [body, setBody] = useState("Hi {{first_name}}, prices are up. Click below for your offer. Unsubscribe anytime.");
  const [hasUnsub, setHasUnsub] = useState(true);
  const [hasAddress, setHasAddress] = useState(true);

  const report = useMemo(
    () => evaluateEmailCompliance({ subjectLine: subject, preheader, body, hasUnsubscribeLink: hasUnsub, hasPhysicalAddress: hasAddress }),
    [subject, preheader, body, hasUnsub, hasAddress],
  );

  const stats = useMemo(() => getEmailStats(), []);
  const ranked = [...stats].sort((a, b) => b.compliance.score - a.compliance.score);

  const phraseMatches = useMemo(() => {
    const phrases = RISKY_PHRASES_BY_CHANNEL.Email;
    return stats.map((s) => {
      const hay = `${s.creative.subjectLine} ${s.creative.preheader} ${s.creative.body}`;
      const hits = phrases.filter((p) => new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(hay));
      return { stat: s, hits };
    }).filter((m) => m.hits.length > 0);
  }, [stats]);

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
          <CardHeader><CardTitle className="text-base">Email live checker — CAN-SPAM / CASL</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 space-y-3">
                <div>
                  <Label>Subject line</Label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
                  <div className="text-xs text-muted-foreground mt-1">{subject.length} chars · inbox preview ~60</div>
                </div>
                <div>
                  <Label>Preheader</Label>
                  <Input value={preheader} onChange={(e) => setPreheader(e.target.value)} />
                </div>
                <div>
                  <Label>Body</Label>
                  <Textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-md border p-2">
                  <Label htmlFor="unsub" className="text-sm">Unsubscribe link present</Label>
                  <Switch id="unsub" checked={hasUnsub} onCheckedChange={setHasUnsub} />
                </div>
                <div className="flex items-center justify-between rounded-md border p-2">
                  <Label htmlFor="addr" className="text-sm">Physical postal address</Label>
                  <Switch id="addr" checked={hasAddress} onCheckedChange={setHasAddress} />
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wide">Compliance score</div>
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
                    <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" /> No CAN-SPAM / CASL violations detected.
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
          <CardHeader><CardTitle className="text-base">Email library — ranked by compliance</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[70px]">Score</TableHead>
                  <TableHead className="w-[60px]">Grade</TableHead>
                  <TableHead>Subject / Campaign</TableHead>
                  <TableHead className="w-[120px]">Risk</TableHead>
                  <TableHead className="w-[100px]">Findings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((s) => (
                  <TableRow key={s.creative.id}>
                    <TableCell className="font-medium tabular-nums">{s.compliance.score}</TableCell>
                    <TableCell><Badge variant="outline" className={gradeColor(s.compliance.grade)}>{s.compliance.grade}</Badge></TableCell>
                    <TableCell>
                      <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                      <div className="text-sm truncate max-w-md">{s.creative.subjectLine}</div>
                    </TableCell>
                    <TableCell><Badge variant="outline">{s.compliance.riskLevel}</Badge></TableCell>
                    <TableCell>{s.compliance.findings.length}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="phrases" className="mt-4 space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Email risky-phrase dictionary</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {RISKY_PHRASES_BY_CHANNEL.Email.map((p) => (
              <Badge key={p} variant="outline" className="text-destructive border-destructive/30">{p}</Badge>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Emails containing risky phrases ({phraseMatches.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Phrases matched</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {phraseMatches.slice(0, 30).map((m) => (
                  <TableRow key={m.stat.creative.id}>
                    <TableCell className="max-w-md">
                      <div className="text-xs text-muted-foreground">{m.stat.creative.id} · {m.stat.creative.campaign}</div>
                      <div className="text-sm line-clamp-2">{m.stat.creative.subjectLine}</div>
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
          <CardHeader><CardTitle className="text-base">Email rule reference</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Law</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead className="w-[110px]">Severity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {EMAIL_RULES.map((r, i) => (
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
