import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Mail, Search as SearchIcon } from "lucide-react";
import { getEmailStats, getGoogleAdsStats, type EmailStats, type GoogleAdsStats } from "@/products/creative/lib/multichannel";
import { fmtPct } from "@/products/creative/lib/mock-data";
import { EmailCreativeDetailDialog, GAdsCreativeDetailDialog } from "@/products/creative/components/creative-detail-dialog";

export function EmailLibrary() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<EmailStats | null>(null);
  const stats = useMemo(() => getEmailStats(), []);
  const list = stats.filter((s) =>
    !q || s.creative.subjectLine.toLowerCase().includes(q.toLowerCase()) ||
    s.creative.id.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex gap-2">
          <Input placeholder="Search email subject…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((s) => (
          <Card
            key={s.creative.id}
            className="cursor-pointer transition-colors hover:bg-accent/40 hover:border-primary/40"
            role="button"
            tabIndex={0}
            onClick={() => setSelected(s)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(s); } }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {s.creative.id}</CardTitle>
                <Badge variant="outline">#{s.creative.campaignStage}</Badge>
              </div>
              <div className="text-xs text-muted-foreground">{s.creative.brand} · {s.creative.campaign}</div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-sm font-medium line-clamp-2">{s.creative.subjectLine}</div>
              <div className="text-xs text-muted-foreground line-clamp-2">{s.creative.preheader}</div>
              <div className="flex flex-wrap gap-1 text-[11px]">
                <Badge variant="secondary">{s.creative.status}</Badge>
                <Badge variant="outline" className={
                  s.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                  : s.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                  : "text-destructive border-destructive/40"
                }>{s.compliance.riskLevel}</Badge>
                <Badge variant="outline">CAN-SPAM {s.compliance.score}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                <div><div className="text-muted-foreground">Open</div><div className="font-medium tabular-nums">{fmtPct(s.openRate)}</div></div>
                <div><div className="text-muted-foreground">Click</div><div className="font-medium tabular-nums">{fmtPct(s.clickRate)}</div></div>
                <div><div className="text-muted-foreground">Unsub</div><div className="font-medium tabular-nums">{fmtPct(s.unsubRate)}</div></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <EmailCreativeDetailDialog stat={selected} open={!!selected} onOpenChange={(v) => { if (!v) setSelected(null); }} />
    </div>
  );
}

export function GoogleAdsLibrary() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<GoogleAdsStats | null>(null);
  const stats = useMemo(() => getGoogleAdsStats(), []);
  const list = stats.filter((s) =>
    !q || s.creative.headlines.join(" ").toLowerCase().includes(q.toLowerCase()) ||
    s.creative.id.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex gap-2">
          <Input placeholder="Search ads…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((s) => (
          <Card
            key={s.creative.id}
            className="cursor-pointer transition-colors hover:bg-accent/40 hover:border-primary/40"
            role="button"
            tabIndex={0}
            onClick={() => setSelected(s)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(s); } }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm flex items-center gap-1"><SearchIcon className="h-3.5 w-3.5" /> {s.creative.id}</CardTitle>
                <Badge variant={s.creative.status === "Disapproved" ? "destructive" : "outline"}>{s.creative.status}</Badge>
              </div>
              <div className="text-xs text-muted-foreground">{s.creative.brand} · {s.creative.campaign}</div>
            </CardHeader>
            <CardContent className="space-y-2">
              <ul className="text-sm space-y-0.5">
                {s.creative.headlines.slice(0, 3).map((h, i) => <li key={i} className="line-clamp-1">• {h}</li>)}
              </ul>
              <div className="text-xs text-muted-foreground line-clamp-2">{s.creative.descriptions[0]}</div>
              <div className="text-[11px] text-muted-foreground truncate">{s.creative.finalUrl}</div>
              <div className="flex flex-wrap gap-1 text-[11px]">
                <Badge variant="outline" className={
                  s.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                  : s.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                  : "text-destructive border-destructive/40"
                }>{s.compliance.riskLevel}</Badge>
                <Badge variant="outline">Policy {s.compliance.score}</Badge>
                <Badge variant="outline">QS {s.qualityScore}/10</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                <div><div className="text-muted-foreground">CTR</div><div className="font-medium tabular-nums">{fmtPct(s.ctr)}</div></div>
                <div><div className="text-muted-foreground">CPC</div><div className="font-medium tabular-nums">${s.cpc.toFixed(2)}</div></div>
                <div><div className="text-muted-foreground">Conv</div><div className="font-medium tabular-nums">{fmtPct(s.conversionRate)}</div></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <GAdsCreativeDetailDialog stat={selected} open={!!selected} onOpenChange={(v) => { if (!v) setSelected(null); }} />
    </div>
  );
}
