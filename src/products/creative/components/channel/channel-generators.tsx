import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles } from "lucide-react";
import { BRANDS } from "@/products/creative/lib/mock-data";
import { evaluateEmailCompliance, evaluateGoogleAdsCompliance } from "@/products/creative/lib/multichannel";
import { toast } from "sonner";

interface EmailVariant {
  subject: string;
  preheader: string;
  body: string;
  compliance: ReturnType<typeof evaluateEmailCompliance>;
}

export function EmailGenerator() {
  const [brand, setBrand] = useState<string>(BRANDS[0]);
  const [tone, setTone] = useState("Friendly");
  const [angle, setAngle] = useState("Cash offer");
  const [audience, setAudience] = useState("Homeowners in target metros");
  const [maxWords, setMaxWords] = useState(80);
  const [variants, setVariants] = useState<EmailVariant[]>([]);

  function generate() {
    const subjects: Record<string, string[]> = {
      "Cash offer": ["{{first_name}}, your cash offer for {{city}}", "Updated cash offer ready for your home"],
      "Home value": ["{{first_name}}, your {{city}} home value report", "Updated home value — quick read"],
      "Agent match": ["Compare top {{city}} agents", "Top agents for your {{city}} listing"],
    };
    const opts = subjects[angle] ?? subjects["Cash offer"];
    const out: EmailVariant[] = opts.slice(0, 3).map((s, i) => {
      const body = `Hi {{first_name}},\n\n${tone === "Urgent" ? "Quick note — " : ""}we have an updated ${angle.toLowerCase()} for your ${`{{city}}`} home. Reply or unsubscribe anytime.\n\n— ${brand}`;
      const v: EmailVariant = {
        subject: s,
        preheader: "Two-minute read. No obligation.",
        body,
        compliance: evaluateEmailCompliance({ subjectLine: s, preheader: "", body, hasUnsubscribeLink: true, hasPhysicalAddress: true }),
      };
      return v;
    });
    setVariants(out);
    toast.success(`Generated ${out.length} email variants`);
    void audience; void maxWords;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Email inputs</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div><Label>Brand</Label>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Angle</Label>
            <Select value={angle} onValueChange={setAngle}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Cash offer", "Home value", "Agent match"].map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Friendly", "Direct", "Urgent"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2"><Label>Audience</Label>
            <Input value={audience} onChange={(e) => setAudience(e.target.value)} />
          </div>
          <div><Label>Max body words</Label>
            <Input type="number" value={maxWords} onChange={(e) => setMaxWords(Number(e.target.value))} />
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button onClick={generate}><Sparkles className="h-4 w-4 mr-1" /> Generate email variants</Button>
      </div>

      {variants.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Generated email variants</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {variants.map((v, i) => (
              <div key={i} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{v.subject}</div>
                  <Badge variant="outline" className={
                    v.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                    : v.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                    : "text-destructive border-destructive/40"
                  }>CAN-SPAM {v.compliance.score}/100</Badge>
                </div>
                <div className="text-xs text-muted-foreground">{v.preheader}</div>
                <Textarea readOnly rows={4} value={v.body} className="text-sm" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface GadsVariant {
  headlines: string[];
  descriptions: string[];
  finalUrl: string;
  compliance: ReturnType<typeof evaluateGoogleAdsCompliance>;
}

export function GoogleAdsGenerator() {
  const [brand, setBrand] = useState<string>(BRANDS[0]);
  const [keyword, setKeyword] = useState("sell home fast");
  const [finalUrl, setFinalUrl] = useState("https://example.com/offer");
  const [variants, setVariants] = useState<GadsVariant[]>([]);

  function generate() {
    const headlineSets = [
      ["Sell Your Home Fast", "Cash Offer in 24 Hours", "No Repairs, No Fees"],
      ["Quick Home Sale", "Skip The Listing", "Get A Cash Offer"],
      ["Trusted Cash Buyer", "Fair Offer In Minutes", "Sell On Your Timeline"],
    ];
    const descSets = [
      ["Get a competitive cash offer for your home with no obligation.", "Trusted by thousands of homeowners across the US."],
      ["We buy homes in any condition. Free, no-obligation quote.", "Close on your timeline, with no repairs or hidden fees."],
      ["Transparent process. Local experts. Fast closing.", "See your offer in minutes — backed by recent local sales data."],
    ];
    const out: GadsVariant[] = headlineSets.map((h, i) => ({
      headlines: h,
      descriptions: descSets[i],
      finalUrl,
      compliance: evaluateGoogleAdsCompliance({ headlines: h, descriptions: descSets[i], finalUrl }),
    }));
    setVariants(out);
    toast.success(`Generated ${out.length} responsive search ad variants`);
    void brand; void keyword;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Google Ads inputs</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div><Label>Brand</Label>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Keyword theme</Label>
            <Input value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          </div>
          <div><Label>Final URL</Label>
            <Input value={finalUrl} onChange={(e) => setFinalUrl(e.target.value)} placeholder="https://…" />
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button onClick={generate}><Sparkles className="h-4 w-4 mr-1" /> Generate RSA variants</Button>
      </div>

      {variants.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Generated RSA variants</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {variants.map((v, i) => (
              <div key={i} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">Variant {i + 1}</div>
                  <Badge variant="outline" className={
                    v.compliance.riskLevel === "Low Risk" ? "text-[color:var(--success)] border-[color:var(--success)]/30"
                    : v.compliance.riskLevel === "Medium Risk" ? "text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40"
                    : "text-destructive border-destructive/40"
                  }>Policy {v.compliance.score}/100</Badge>
                </div>
                <div className="space-y-1">
                  <div className="text-xs uppercase text-muted-foreground">Headlines</div>
                  {v.headlines.map((h, idx) => (
                    <div key={idx} className="text-sm">• {h} <span className="text-xs text-muted-foreground">({h.length}/30)</span></div>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="text-xs uppercase text-muted-foreground">Descriptions</div>
                  {v.descriptions.map((d, idx) => (
                    <div key={idx} className="text-sm">• {d} <span className="text-xs text-muted-foreground">({d.length}/90)</span></div>
                  ))}
                </div>
                <div className="text-xs text-muted-foreground">URL: {v.finalUrl}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
