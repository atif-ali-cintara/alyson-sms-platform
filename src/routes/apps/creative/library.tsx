import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  CREATIVES, STATUSES, BRANDS, OFFER_TYPES, ANGLES, billingRisk, estimateExpanded, extractPlaceholders,
} from "@/products/creative/lib/mock-data";
import { toast } from "sonner";

import { ChannelTabs } from "@/products/creative/components/channel-tabs";
import { EmailLibrary, GoogleAdsLibrary } from "@/products/creative/components/channel/channel-library";
import { SmsCreativeDetailDialog } from "@/products/creative/components/creative-detail-dialog";
import type { Creative } from "@/products/creative/lib/mock-data";

export const Route = createFileRoute("/apps/creative/library")({
  head: () => ({ meta: [{ title: "Creative Library" }] }),
  component: LibraryMultiChannel,
});

function LibraryMultiChannel() {
  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Creative Library</h1>
        <p className="text-sm text-muted-foreground">Central repository of all creatives across channels.</p>
      </div>
      <ChannelTabs sms={<LibraryPage />} email={<EmailLibrary />} gads={<GoogleAdsLibrary />} />
    </div>
  );
}

function LibraryPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [stage, setStage] = useState("all");
  const [newText, setNewText] = useState("");
  const [selected, setSelected] = useState<Creative | null>(null);

  const list = useMemo(() => CREATIVES.filter((c) =>
    (q === "" || c.text.toLowerCase().includes(q.toLowerCase()) || c.id.toLowerCase().includes(q.toLowerCase())) &&
    (status === "all" || c.status === status) &&
    (stage === "all" || c.sendStage === Number(stage))
  ), [q, status, stage]);

  const expanded = estimateExpanded(newText);
  const risk = billingRisk(expanded);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-end gap-3">

        <Dialog>
          <DialogTrigger asChild><Button>Add creative</Button></DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>New creative</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Label>Text</Label>
              <Textarea rows={4} value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="Hi #fname#, …" />
              <div className="text-xs text-muted-foreground flex gap-4">
                <span>{newText.length} chars</span>
                <span>~{expanded} expanded</span>
                <span>Billing: <strong>{risk}</strong></span>
                <span>Placeholders: {extractPlaceholders(newText).join(", ") || "none"}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Brand</Label>
                  <Select defaultValue={BRANDS[0]}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Offer</Label>
                  <Select defaultValue={OFFER_TYPES[0]}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{OFFER_TYPES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Angle</Label>
                  <Select defaultValue={ANGLES[0]}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ANGLES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Send #</Label>
                  <Select defaultValue="1">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{[1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>Send #{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => { toast.success("Submitted for approval"); setNewText(""); }}>Submit for approval</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap gap-2">
          <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sends</SelectItem>
              {[1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>Send #{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((c) => (
          <Card
            key={c.id}
            className="overflow-hidden cursor-pointer transition-colors hover:bg-accent/40 hover:border-primary/40"
            role="button"
            tabIndex={0}
            onClick={() => setSelected(c)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(c); } }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">{c.id}</CardTitle>
                <Badge variant="outline">#{c.sendStage}</Badge>
              </div>
              <div className="text-xs text-muted-foreground">{c.brand}</div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm leading-relaxed line-clamp-4">{c.text}</p>
              <div className="flex flex-wrap gap-1">
                <Badge variant="secondary">{c.status}</Badge>
                <Badge variant="outline">{c.offerType}</Badge>
                <Badge variant="outline">{c.angle}</Badge>
                <Badge variant="outline" className={
                  c.smsBillingRisk === "1X Safe" ? "border-[color:var(--success)]/40 text-[color:var(--success)]" :
                  c.smsBillingRisk === "Borderline" ? "border-[color:var(--warning)]/40 text-[color:var(--warning-foreground)] bg-[color:var(--warning)]/15" :
                  "border-destructive/40 text-destructive"
                }>{c.smsBillingRisk}</Badge>
              </div>
              <div className="text-xs text-muted-foreground flex gap-3">
                <span>{c.characterCount} chars</span>
                <span>~{c.estimatedExpandedLength} expanded</span>
                <span>{c.placeholders.length} placeholders</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <SmsCreativeDetailDialog
        creative={selected}
        open={!!selected}
        onOpenChange={(v) => { if (!v) setSelected(null); }}
      />
    </div>
  );
}
