import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScoreBadge, StatusBadge } from "@/products/compliance/components/score-badge";
import { landingPages, companies, brands } from "@/products/compliance/lib/mock-data";
import { Globe, Camera, Check, X, Upload, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/landing-qa")({
  head: () => ({ meta: [{ title: "Landing Page QA — Alyson Compliance" }] }),
  component: LandingQA,
});

function Yes({ ok }: { ok: boolean }) {
  return ok
    ? <Check className="h-4 w-4 text-success" />
    : <X className="h-4 w-4 text-destructive" />;
}

function LandingQA() {
  const [url, setUrl] = useState("");
  return (
    <div>
      <PageHeader
        title="Landing Page QA"
        description="Scan landing pages for required disclosures, brand consistency, and consent surfaces."
        actions={
          <>
            <Button variant="outline" size="sm"><Upload className="mr-1 h-4 w-4" /> Upload CSV</Button>
            <Button size="sm" onClick={() => toast.success("Scan queued")}><RefreshCw className="mr-1 h-4 w-4" /> Re-scan all</Button>
          </>
        }
      />
      <div className="space-y-4 p-6">
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 p-3">
            <Globe className="ml-1 h-4 w-4 text-muted-foreground" />
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/landing" className="flex-1" />
            <Button onClick={() => { if (url) { toast.success(`Scanning ${url}`); setUrl(""); } }}>Scan URL</Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {landingPages.map((p) => {
            const co = companies.find((c) => c.id === p.companyId);
            const br = brands.find((b) => b.id === p.brandId);
            return (
              <Card key={p.id}>
                <div className="flex aspect-[16/9] items-center justify-center border-b border-border bg-gradient-to-br from-muted to-muted/40 text-muted-foreground">
                  <Camera className="h-8 w-8" />
                  <span className="ml-2 text-xs">Screenshot · {p.lastScanned}</span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-start justify-between gap-2 text-sm">
                    <span className="truncate">{p.url}</span>
                    <ScoreBadge score={p.score} />
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{co?.legalName} · {br?.name}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-xs">
                    <Row label="Privacy Policy" ok={p.privacyPolicy} />
                    <Row label="Terms" ok={p.terms} />
                    <Row label="Address" ok={p.address} />
                    <Row label="HTTPS" ok={p.https} />
                    <Row label="Brand consistent" ok={p.brandConsistent} />
                    <Row label="Legal name match" ok={p.legalNameConsistent} />
                    <Row label="Channel brand match" ok={p.channelBrandMatch} />
                    <Row label="Not thin / suspicious" ok={!p.thinSite} />
                  </div>
                  {p.fixes.length > 0 && (
                    <div className="rounded-md border border-warning/30 bg-warning/10 p-2 text-xs">
                      <div className="mb-1 font-semibold text-warning-foreground">Recommended fixes</div>
                      <ul className="ml-4 list-disc space-y-0.5">
                        {p.fixes.map((f) => <li key={f}>{f}</li>)}
                      </ul>
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success("Re-scan queued")}>
                    <RefreshCw className="mr-1 h-3 w-3" /> Re-scan & compare versions
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded border border-border px-2 py-1">
      <span className="text-muted-foreground">{label}</span>
      <Yes ok={ok} />
    </div>
  );
}
