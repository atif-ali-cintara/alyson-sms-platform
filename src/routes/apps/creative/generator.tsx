import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  BRANDS, OFFER_TYPES, ANGLES, PLATFORMS, billingRisk, estimateExpanded,
} from "@/products/creative/lib/mock-data";
import { Sparkles, Save, Send } from "lucide-react";
import { toast } from "sonner";

import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { EmailGenerator, GoogleAdsGenerator } from "@/products/creative/components/channel/channel-generators";

export const Route = createFileRoute("/apps/creative/generator")({
  head: () => ({ meta: [{ title: "AI Creative Generator" }] }),
  component: GeneratorMultiChannel,
});

function GeneratorMultiChannel() {
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">AI Creative Generator</h1>
          <p className="text-sm text-muted-foreground">Controlled generation per channel with compliance + character/word budgets baked in.</p>
        </div>
      </div>
      <ChannelTabs
        sms={<Generator />}
        email={<EmailGenerator />}
        gads={<GoogleAdsGenerator />}
      />
    </div>
  );
}

interface Variant {
  text: string;
  angle: string;
  stage: number;
  chars: number;
  expanded: number;
  risk: ReturnType<typeof billingRisk>;
  rationale: string;
  riskFlags: string[];
}

function generateVariants(p: {
  brand: string; offer: string; angle: string; stage: number;
  tone: string; audience: string; maxChars: number; optOut: string;
}): Variant[] {
  const tones: Record<string, string[]> = {
    Friendly: ["Hi #fname#", "Hey #firstname#"],
    Direct: ["#firstname#,", "Notice for #location#:"],
    Urgent: ["Last chance #firstname#:", "Only 2 days left,"],
  };
  const openers = tones[p.tone] ?? tones.Friendly;
  const bodies: Record<string, string[]> = {
    "Cash offer": ["cash offers are trending in your area. See yours:", "your home qualifies for a cash offer in #location#."],
    "Home value": ["prices are up in your city. Get an updated value for #location#:", "see your updated home value:"],
    "Local buyer": ["local buyer looking for property like yours in #location#. View offer:", "a buyer near #location# is interested:"],
    "Buyer match": ["buyer match found for your home. See offer:", "we matched a buyer to your address. View:"],
    "Agent match": ["let cash buyers & agents compete for your home. Start here:", "top local agents want to compete for your listing:"],
    "Selling options": ["explore your selling options — agent, cash, or hybrid:", "your selling options for #location#:"],
    "Quick offer": ["quick offer ready for your #location# home. Tap:", "1-tap cash offer for your home:"],
    "Reminder": ["people are still interested in #location#. View pending offer:", "your offer is still pending:"],
    "Final reminder": ["final reminder — view your cash offer:", "one last time — view your offer:"],
    "Scarcity/urgency": ["just 2 days left to view your offer:", "your offer expires soon:"],
    "Link correction": ["sorry the last link didn't work. Try this:", "fixed link — view offer:"],
    "Owner confirmation": ["we have a buyer for your home. Are you the owner?", "confirming you own this property — see offer:"],
    "Property match": ["property match found in #location#:", "we found a buyer for a home like yours:"],
  };
  const bodyOptions = bodies[p.angle] ?? bodies["Cash offer"];
  const cta = "#customField1#";
  const variants: Variant[] = [];
  for (let i = 0; i < 4; i++) {
    const text = `${openers[i % openers.length]}, ${bodyOptions[i % bodyOptions.length]} ${cta} ${p.optOut}`;
    const expanded = estimateExpanded(text);
    const flags: string[] = [];
    if (/\b(last|final|hurry|expire|only|2 days|now)\b/i.test(text)) flags.push("Urgency wording");
    if (/buyer for your (exact )?home/i.test(text)) flags.push("Buyer specificity claim");
    if (expanded > p.maxChars) flags.push("Over character target");
    variants.push({
      text, angle: p.angle, stage: p.stage,
      chars: text.length, expanded,
      risk: billingRisk(expanded),
      rationale: `Variant ${i + 1} — ${p.tone} tone, ${p.angle} angle for Send #${p.stage}.`,
      riskFlags: flags,
    });
  }
  return variants;
}

function Generator() {
  const [brand, setBrand] = useState(BRANDS[0]);
  const [offer, setOffer] = useState<string>(OFFER_TYPES[0]);
  const [angle, setAngle] = useState<string>(ANGLES[0]);
  const [stage, setStage] = useState("1");
  const [tone, setTone] = useState("Friendly");
  const [audience, setAudience] = useState("Homeowners in target metros");
  const [optOut, setOptOut] = useState("Reply STOP to opt out.");
  const [maxChars, setMaxChars] = useState(155);
  const [variants, setVariants] = useState<Variant[]>([]);

  const run = () => {
    const out = generateVariants({ brand, offer, angle, stage: Number(stage), tone, audience, maxChars, optOut });
    setVariants(out);
    toast.success(`Generated ${out.length} variants`);
  };

  return (
    <div className="space-y-4">


      <Card>
        <CardHeader><CardTitle className="text-base">Inputs</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div><Label>Brand</Label>
            <Select value={brand} onValueChange={(v) => setBrand(v as typeof brand)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Offer type</Label>
            <Select value={offer} onValueChange={setOffer}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{OFFER_TYPES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Send #</Label>
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{[1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>Send #{n}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Angle</Label>
            <Select value={angle} onValueChange={setAngle}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{ANGLES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Friendly","Direct","Urgent"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Platform</Label>
            <Select defaultValue={PLATFORMS[0]}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2"><Label>Audience</Label>
            <Input value={audience} onChange={(e) => setAudience(e.target.value)} />
          </div>
          <div><Label>Max char target</Label>
            <Input type="number" value={maxChars} onChange={(e) => setMaxChars(Number(e.target.value))} />
          </div>
          <div className="md:col-span-3"><Label>Opt-out phrase</Label>
            <Input value={optOut} onChange={(e) => setOptOut(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={run}><Sparkles className="h-4 w-4 mr-1" /> Generate variants</Button>
      </div>

      {variants.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Generated variants</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {variants.map((v, i) => (
              <div key={i} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm leading-relaxed flex-1">{v.text}</div>
                  <Badge variant={v.risk === "1X Safe" ? "secondary" : "outline"} className={
                    v.risk === "1X Safe" ? "" :
                    v.risk === "Borderline" ? "border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/15" :
                    "border-destructive/40 text-destructive"
                  }>{v.risk}</Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>{v.chars} chars</span>
                  <span>~{v.expanded} expanded</span>
                  <span>Angle: {v.angle}</span>
                  <span>Send #{v.stage}</span>
                </div>
                {v.riskFlags.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap">
                    {v.riskFlags.map((f) => (
                      <Badge key={f} variant="outline" className="border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/10">{f}</Badge>
                    ))}
                  </div>
                )}
                <div className="text-xs text-muted-foreground">{v.rationale}</div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => toast.success("Saved as draft")}><Save className="h-3 w-3 mr-1" /> Draft</Button>
                  <Button size="sm" variant="outline" onClick={() => toast.success("Added to testing pool")}>Test</Button>
                  <Button size="sm" onClick={() => toast.success("Sent for approval")}><Send className="h-3 w-3 mr-1" /> Approve</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
