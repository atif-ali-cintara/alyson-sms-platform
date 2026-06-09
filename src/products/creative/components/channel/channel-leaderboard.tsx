import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";
import { getEmailStats, getGoogleAdsStats } from "@/products/creative/lib/multichannel";
import { fmtPct, fmtRpm } from "@/products/creative/lib/mock-data";

export function EmailLeaderboard() {
  const stats = useMemo(() =>
    getEmailStats().map((s) => ({
      ...s,
      composite: Math.max(0, Math.min(100,
        s.openRate * 120 + s.clickRate * 80 + s.compliance.score * 0.3 - s.unsubRate * 1000 - s.bounceRate * 500,
      )),
    })).sort((a, b) => b.composite - a.composite),
  []);

  return (
    <Card>
      <CardHeader><CardTitle className="text-base flex items-center gap-2"><Trophy className="h-4 w-4 text-primary" /> Email leaderboard</CardTitle></CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead className="w-10">#</TableHead>
            <TableHead>Subject / Campaign</TableHead>
            <TableHead className="text-right">Sent</TableHead>
            <TableHead className="text-right">Open %</TableHead>
            <TableHead className="text-right">Click %</TableHead>
            <TableHead className="text-right">Unsub %</TableHead>
            <TableHead className="text-right">RPM</TableHead>
            <TableHead>Compliance</TableHead>
            <TableHead className="text-right">Composite</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {stats.map((s, i) => (
              <TableRow key={s.creative.id}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="max-w-md">
                  <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                  <div className="text-sm truncate">{s.creative.subjectLine}</div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{s.sent.toLocaleString()}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(s.openRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(s.clickRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(s.unsubRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtRpm(s.rpm)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={
                    s.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                    : s.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                    : "text-destructive border-destructive/40"
                  }>{s.compliance.score}/100</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums font-medium">{s.composite.toFixed(0)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function GoogleAdsLeaderboard() {
  const stats = useMemo(() =>
    getGoogleAdsStats().map((s) => ({
      ...s,
      composite: Math.max(0, Math.min(100,
        s.ctr * 600 + s.conversionRate * 200 + s.qualityScore * 4 + s.compliance.score * 0.3 - (s.creative.status === "Disapproved" ? 40 : 0),
      )),
    })).sort((a, b) => b.composite - a.composite),
  []);

  return (
    <Card>
      <CardHeader><CardTitle className="text-base flex items-center gap-2"><Trophy className="h-4 w-4 text-primary" /> Google Ads leaderboard</CardTitle></CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead className="w-10">#</TableHead>
            <TableHead>Campaign / Headlines</TableHead>
            <TableHead className="text-right">Impr.</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">CPC</TableHead>
            <TableHead className="text-right">Conv %</TableHead>
            <TableHead className="text-right">QS</TableHead>
            <TableHead>Compliance</TableHead>
            <TableHead className="text-right">Composite</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {stats.map((s, i) => (
              <TableRow key={s.creative.id}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="max-w-md">
                  <div className="text-xs text-muted-foreground">{s.creative.id} · {s.creative.campaign}</div>
                  <div className="text-sm truncate">{s.creative.headlines.join(" · ")}</div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{s.impressions.toLocaleString()}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(s.ctr)}</TableCell>
                <TableCell className="text-right tabular-nums">${s.cpc.toFixed(2)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(s.conversionRate)}</TableCell>
                <TableCell className="text-right tabular-nums">{s.qualityScore}/10</TableCell>
                <TableCell>
                  <Badge variant="outline" className={
                    s.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                    : s.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                    : "text-destructive border-destructive/40"
                  }>{s.compliance.score}/100</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums font-medium">{s.composite.toFixed(0)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
