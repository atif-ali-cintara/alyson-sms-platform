import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClients, useCreatives, usePhoneNumbers, usePlatforms } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

const VERTICALS = ["Auto", "Solar", "Insurance", "Home Services", "Healthcare", "Retail", "Fintech"];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NewCampaignDialog({ open, onOpenChange }: Props) {
  const [step, setStep] = useState(0);
  const [campaignName, setCampaignName] = useState("");
  const [clientId, setClientId] = useState("");
  const [vertical, setVertical] = useState("Auto");
  const [platformId, setPlatformId] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [creativeId, setCreativeId] = useState("");
  const [audience, setAudience] = useState("");
  const [landingPage, setLandingPage] = useState("https://alyson.io/");
  const [saving, setSaving] = useState(false);

  const { data: clients = [] } = useClients();
  const { data: platforms = [] } = usePlatforms();
  const { data: phones = [] } = usePhoneNumbers();
  const { data: creatives = [] } = useCreatives();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const reset = () => {
    setStep(0);
    setCampaignName("");
    setClientId("");
    setVertical("Auto");
    setPlatformId("");
    setPhoneNumberId("");
    setCreativeId("");
    setAudience("");
    setLandingPage("https://alyson.io/");
  };

  const handleClose = (o: boolean) => {
    if (!o) reset();
    onOpenChange(o);
  };

  const canNext =
    step === 0
      ? campaignName.trim() && clientId && vertical
      : step === 1
        ? platformId && phoneNumberId && creativeId
        : true;

  const handleCreate = async () => {
    setSaving(true);
    try {
      const campaign = await api.createCampaign({
        campaignName: campaignName.trim(),
        clientId: Number(clientId),
        vertical,
        platformId: Number(platformId.replace("pl_", "")),
        phoneNumberId: Number(phoneNumberId.replace("pn_", "")),
        creativeId: Number(creativeId.replace("cr_", "")),
        audience: audience.trim() || undefined,
        landingPage: landingPage.trim() || undefined,
      });
      toast.success(`Campaign ${campaign.name} created`);
      void qc.invalidateQueries({ queryKey: ["campaigns"] });
      void qc.invalidateQueries({ queryKey: ["overview"] });
      handleClose(false);
      void navigate({ to: "/campaigns/$id", params: { id: campaign.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create campaign");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New campaign setup</DialogTitle>
          <DialogDescription>
            Step {step + 1} of 3 — {step === 0 ? "Basics" : step === 1 ? "Routing & creative" : "Review"}
          </DialogDescription>
        </DialogHeader>

        {step === 0 && (
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="name">Campaign code</Label>
              <Input id="name" placeholder="e.g. ACQ-215" value={campaignName} onChange={(e) => setCampaignName(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label>Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Vertical</Label>
              <Select value={vertical} onValueChange={setVertical}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VERTICALS.map((v) => (
                    <SelectItem key={v} value={v}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 py-2">
            <div>
              <Label>Platform</Label>
              <Select value={platformId} onValueChange={setPlatformId}>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select platform" /></SelectTrigger>
                <SelectContent>
                  {platforms.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Phone number</Label>
              <Select value={phoneNumberId} onValueChange={setPhoneNumberId}>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select number" /></SelectTrigger>
                <SelectContent>
                  {phones.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.number} · rep {p.reputation}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Creative</Label>
              <Select value={creativeId} onValueChange={setCreativeId}>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="Select creative" /></SelectTrigger>
                <SelectContent>
                  {creatives.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.theme} — {c.copy.slice(0, 40)}…</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="audience">Audience segment</Label>
              <Textarea id="audience" placeholder="e.g. High-intent auto shoppers, 30-day lookback" value={audience} onChange={(e) => setAudience(e.target.value)} className="mt-1.5 min-h-[72px]" />
            </div>
            <div>
              <Label htmlFor="lp">Landing page URL</Label>
              <Input id="lp" value={landingPage} onChange={(e) => setLandingPage(e.target.value)} className="mt-1.5" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="rounded-md border border-border bg-muted/30 p-4 text-sm space-y-2">
            <Row label="Campaign" value={campaignName} />
            <Row label="Client" value={clients.find((c) => String(c.id) === clientId)?.name ?? clientId} />
            <Row label="Vertical" value={vertical} />
            <Row label="Platform" value={platforms.find((p) => p.id === platformId)?.name ?? ""} />
            <Row label="Phone" value={phones.find((p) => p.id === phoneNumberId)?.number ?? ""} />
            <Row label="Creative" value={creatives.find((c) => c.id === creativeId)?.theme ?? ""} />
            {audience && <Row label="Audience" value={audience} />}
            <Row label="Landing page" value={landingPage} />
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {step > 0 && (
            <CtaButton variant="secondary" type="button" onClick={() => setStep((s) => s - 1)}>Back</CtaButton>
          )}
          {step < 2 ? (
            <CtaButton variant="primary" type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>Continue</CtaButton>
          ) : (
            <CtaButton variant="primary" type="button" disabled={saving} onClick={() => void handleCreate()}>
              {saving ? "Creating…" : "Create campaign"}
            </CtaButton>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}
