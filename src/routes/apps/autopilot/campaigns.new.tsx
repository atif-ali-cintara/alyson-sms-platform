import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NotConnectedButton, NotConnectedNotice } from "@/products/autopilot/components/not-connected";
import type { AudiencePipelineResult, PipelineRow } from "@/products/autopilot/lib/audience-pipeline";
import { parseCsv } from "@/products/autopilot/lib/audience-csv";
import { getIntegrationStatusFn, runAudiencePipelineFn } from "@/products/autopilot/pipeline-server";
import {
  CheckCircle2, Upload, FileText, Sparkles, MapPin, Wand2,
  Eye, CalendarClock, AlertTriangle, Download, RefreshCw, Plug,
} from "lucide-react";
import { cn } from "@/products/autopilot/lib/utils";


export const Route = createFileRoute("/apps/autopilot/campaigns/new")({
  head: () => ({
    meta: [
      { title: "Create campaign — SMS Auto-Pilot" },
      { name: "description", content: "8-step wizard: setup, upload, clean, shorten, enrich, creative, review, schedule." },
    ],
  }),
  component: WizardPage,
});

const steps = [
  { n: 1, label: "Campaign setup", icon: FileText },
  { n: 2, label: "Upload audience", icon: Upload },
  { n: 3, label: "Clean & comply", icon: CheckCircle2 },
  { n: 4, label: "Shorten addresses", icon: MapPin },
  { n: 5, label: "Validator enrichment", icon: Sparkles },
  { n: 6, label: "Creative", icon: Wand2 },
  { n: 7, label: "Final review", icon: Eye },
  { n: 8, label: "Schedule", icon: CalendarClock },
];

type Form = {
  name: string; source: string; campaign: string; medium: string; offer: string;
  sendType: "Immediate" | "Scheduled"; scheduledAt: string;
  windowStart: string; windowEnd: string; timezone: string;
  platform: "Klaviyo"; sequenceName: string; sendNumber: 1 | 2 | 3 | 4; dropId: string;
  trackingLink: string;
};

type IntegrationFlags = {
  blacklistAlliance: boolean;
  palisadePrepop: boolean;
  klaviyoSms: boolean;
};

function WizardPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Form>({
    name: "", source: "aff-cc", campaign: "R-CPL-001", medium: "affiliate", offer: "",
    sendType: "Scheduled", scheduledAt: "",
    windowStart: "09:00", windowEnd: "17:00", timezone: "America/Los_Angeles",
    platform: "Klaviyo", sequenceName: "", sendNumber: 1, dropId: "",
    trackingLink: "",
  });
  const [csvText, setCsvText] = useState("");
  const [csvName, setCsvName] = useState<string | null>(null);
  const [pipelineResult, setPipelineResult] = useState<AudiencePipelineResult | null>(null);
  const [pipelineBusy, setPipelineBusy] = useState(false);
  const [integrations, setIntegrations] = useState<IntegrationFlags | null>(null);
  useEffect(() => {
    let cancelled = false;
    void getIntegrationStatusFn()
      .then((s) => {
        if (!cancelled) setIntegrations(s as IntegrationFlags);
      })
      .catch(() => {
        if (!cancelled) setIntegrations({ blacklistAlliance: false, palisadePrepop: false, klaviyoSms: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const preview = useMemo(() => {
    if (!csvText) return null;
    try {
      const { headers, rows } = parseCsv(csvText);
      return { headers, rowCount: rows.length };
    } catch {
      return null;
    }
  }, [csvText]);

  const runPipeline = useCallback(async () => {
    if (!csvText.trim()) {
      toast.error("Upload a CSV first.");
      return;
    }
    if (!form.dropId.trim()) {
      toast.error("Enter a Drop ID in step 1 before running the pipeline.");
      return;
    }
    setPipelineBusy(true);
    try {
      const result = await runAudiencePipelineFn({
        data: {
          csvText,
          dropId: form.dropId.trim(),
          source: form.source.trim(),
          campaign: form.campaign.trim(),
          medium: form.medium.trim(),
          trackingLink: form.trackingLink.trim() || undefined,
        },
      });
      setPipelineResult(result as AudiencePipelineResult);
      if ((result as AudiencePipelineResult).warnings?.length) {
        for (const w of (result as AudiencePipelineResult).warnings) toast.warning(w);
      }
      toast.success("Audience pipeline finished.");
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Pipeline failed.");
    } finally {
      setPipelineBusy(false);
    }
  }, [csvText, form.dropId, form.source, form.campaign, form.medium, form.trackingLink]);

  function next() { setStep((s) => Math.min(8, s + 1)); }
  function prev() { setStep((s) => Math.max(1, s - 1)); }

  return (
    <>
      <PageHeader
        title="Create campaign"
        subtitle="Steps 1–5 mirror your n8n flow through Palisade prepop validation. Klaviyo send is stubbed until platform APIs are wired."
        action={
          <>
            <a href="/campaigns" className="inline-flex items-center h-8 px-3 rounded-md border border-border bg-card text-foreground hover:bg-muted text-xs font-bold no-underline">Cancel</a>
            {step < 8 && <Button variant="cta" onClick={next}>Continue</Button>}
          </>
        }
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
        {integrations && (
          <div className="lg:col-span-2 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Plug className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Live integrations (server env):</span>
              <Badge tone={integrations.blacklistAlliance ? "success" : "warning"}>
                Blacklist Alliance {integrations.blacklistAlliance ? "key set" : "needs BLACKLIST_ALLIANCE_API_KEY"}
              </Badge>
              <Badge tone={integrations.palisadePrepop ? "success" : "neutral"}>
                Palisade prepop {integrations.palisadePrepop ? "PALISADE_API_KEY set (Bearer)" : "optional Bearer token"}
              </Badge>
              <Badge tone="destructive">Klaviyo SMS — not wired</Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              In your n8n export the Blacklist key was embedded in the request URL (<code className="text-foreground">?key=…</code>). This app never reads workflow JSON—it expects the same secret in{" "}
              <code className="text-foreground">BLACKLIST_ALLIANCE_API_KEY</code> inside <code className="text-foreground">.env</code> or <code className="text-foreground">.env.local</code> (loaded when you run{" "}
              <code className="text-foreground">npm run dev</code>). Restart the dev server after saving.
            </p>
          </div>
        )}
        <aside className="rounded-xl border border-border bg-card p-3 h-fit">
          <ol className="space-y-1">
            {steps.map((s) => {
              const done = s.n < step;
              const active = s.n === step;
              return (
                <li key={s.n}>
                  <button
                    type="button"
                    onClick={() => setStep(s.n)}
                    className={cn(
                      "w-full text-left px-3 h-10 rounded-md flex items-center gap-2.5 text-sm transition-colors",
                      active ? "bg-tab-active-bg text-tab-active-text border border-tab-active-stroke"
                             : "text-nav-idle-text hover:bg-nav-hover-bg hover:text-nav-hover-text border border-transparent",
                    )}
                  >
                    <span className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums",
                      done ? "bg-success text-success-foreground" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}>{done ? "✓" : s.n}</span>
                    <span className="truncate">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <section className="space-y-3 min-w-0">
          {step === 1 && <Step1CampaignSetup form={form} setForm={setForm} />}
          {step === 2 && (
            <Step2UploadAudience
              csvName={csvName}
              preview={preview}
              onPick={async (file) => {
                setCsvName(file.name);
                const text = await file.text();
                setCsvText(text);
                setPipelineResult(null);
              }}
            />
          )}
          {step === 3 && (
            <Step3CleanCompliance
              pipelineResult={pipelineResult}
              pipelineBusy={pipelineBusy}
              onRun={runPipeline}
              blacklistConfigured={integrations?.blacklistAlliance ?? false}
            />
          )}
          {step === 4 && <Step4ShortenAddresses pipelineResult={pipelineResult} />}
          {step === 5 && <Step5ValidatorEnrichment pipelineResult={pipelineResult} />}
          {step === 6 && <Step6Creative />}
          {step === 7 && <Step7FinalReview form={form} pipelineResult={pipelineResult} />}
          {step === 8 && <Step8Schedule form={form} pipelineResult={pipelineResult} />}

          <div className="flex items-center justify-between pt-2">
            <Button variant="cta-secondary" onClick={prev} disabled={step === 1}>Back</Button>
            <div className="flex items-center gap-2">
              {step < 8 && <Button variant="cta" onClick={next}>{step === 7 ? "Go to scheduling" : "Continue"}</Button>}
              {step === 8 && (
                <NotConnectedButton variant="cta" integration="Klaviyo">
                  <CalendarClock />Schedule via Klaviyo
                </NotConnectedButton>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function Card({ title, sub, children, action }: { title: string; sub?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3">
        <div><h2 className="text-base font-semibold">{title}</h2>{sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}</div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-1.5">{label}</div>
      {children}
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </label>
  );
}

const inputCls = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Step1CampaignSetup({ form, setForm }: { form: Form; setForm: (f: Form) => void }) {
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v });
  return (
    <Card title="Campaign setup" sub="Source / campaign / medium map into affiliate URLs exactly like the n8n Set node + Generate Links step.">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Campaign name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Roof Repair · Q2 wave" /></Field>
        <Field label="Offer name"><input className={inputCls} value={form.offer} onChange={(e) => set("offer", e.target.value)} placeholder="Free roof estimate" /></Field>
        <Field label="Source (utm / aff)" hint="Default aff-cc — matches legacy workflow."><input className={inputCls} value={form.source} onChange={(e) => set("source", e.target.value)} /></Field>
        <Field label="Campaign field (utm_campaign)" hint="Default R-CPL-001 — aligned with n8n."><input className={inputCls} value={form.campaign} onChange={(e) => set("campaign", e.target.value)} /></Field>
        <Field label="Medium"><input className={inputCls} value={form.medium} onChange={(e) => set("medium", e.target.value)} /></Field>
        <Field label="Optional tracking link base" hint="When set, builds the secondary prepop URL (n8n “Generate new prepop link”). Leave blank to skip.">
          <input className={inputCls} value={form.trackingLink} onChange={(e) => set("trackingLink", e.target.value)} placeholder="https://your-domain.com/sms-landing" />
        </Field>
        <Field label="Platform">
          <select className={inputCls} value={form.platform} disabled>
            <option>Klaviyo</option>
          </select>
        </Field>
        <Field label="Send type">
          <select className={inputCls} value={form.sendType} onChange={(e) => set("sendType", e.target.value as Form["sendType"])}>
            <option>Scheduled</option><option>Immediate</option>
          </select>
        </Field>
        <Field label="Scheduled date / time">
          <input type="datetime-local" className={inputCls} value={form.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} disabled={form.sendType === "Immediate"} />
        </Field>
        <Field label="Window start"><input type="time" className={inputCls} value={form.windowStart} onChange={(e) => set("windowStart", e.target.value)} /></Field>
        <Field label="Window end"><input type="time" className={inputCls} value={form.windowEnd} onChange={(e) => set("windowEnd", e.target.value)} /></Field>
        <Field label="Timezone">
          <select className={inputCls} value={form.timezone} onChange={(e) => set("timezone", e.target.value)}>
            <option value="America/Los_Angeles">Pacific (PT)</option>
            <option value="America/Denver">Mountain (MT)</option>
            <option value="America/Chicago">Central (CT)</option>
            <option value="America/New_York">Eastern (ET)</option>
            <option value="audience-local">Audience local time</option>
          </select>
        </Field>
        <Field label="Sequence name"><input className={inputCls} value={form.sequenceName} onChange={(e) => set("sequenceName", e.target.value)} placeholder="Roof Repair · Q2 wave" /></Field>
        <Field label="Send number">
          <select className={inputCls} value={form.sendNumber} onChange={(e) => set("sendNumber", Number(e.target.value) as Form["sendNumber"])}>
            <option value={1}>Send 1</option><option value={2}>Send 2</option><option value={3}>Send 3</option><option value={4}>Send 4</option>
          </select>
        </Field>
        <Field label="Drop ID" hint="Required for pipeline — injected into every row like the Google Sheet merge in n8n.">
          <input className={inputCls} value={form.dropId} onChange={(e) => set("dropId", e.target.value)} placeholder="CCTX00001187" />
        </Field>
      </div>
    </Card>
  );
}

function Step2UploadAudience({
  csvName,
  preview,
  onPick,
}: {
  csvName: string | null;
  preview: { headers: string[]; rowCount: number } | null;
  onPick: (file: File) => Promise<void>;
}) {
  return (
    <Card title="Upload audience CSV" sub="Required columns: phone, fname, lname (or first/last), email, address (address_line_1), city, state, zip. Drop ID comes from step 1.">
      <label className="block cursor-pointer border-2 border-dashed border-border rounded-xl p-10 text-center hover:bg-muted/40 transition-colors">
        <input
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onPick(f);
          }}
        />
        <Upload className="h-8 w-8 text-muted-foreground mx-auto" />
        <div className="text-sm font-medium mt-2">{csvName ? csvName : "Drop CSV here or click to browse"}</div>
        <div className="text-xs text-muted-foreground mt-1">Max 10,000 rows processed server-side</div>
      </label>
      {preview && (
        <div className="mt-4 text-sm rounded-lg border border-border bg-muted/20 p-4">
          <div className="font-medium">{preview.rowCount.toLocaleString()} data rows detected</div>
          <div className="text-xs text-muted-foreground mt-2 break-all">
            Columns: {preview.headers.slice(0, 24).join(", ")}{preview.headers.length > 24 ? "…" : ""}
          </div>
        </div>
      )}
      {!preview && (
        <NotConnectedNotice
          className="mt-4"
          title="Ready when you are"
          description="Choose a CSV file to preview columns here. Processing happens from step 3 using the server pipeline."
        />
      )}
    </Card>
  );
}

function Step3CleanCompliance({
  pipelineResult,
  pipelineBusy,
  onRun,
  blacklistConfigured,
}: {
  pipelineResult: AudiencePipelineResult | null;
  pipelineBusy: boolean;
  onRun: () => void;
  blacklistConfigured: boolean;
}) {
  const s = pipelineResult?.stats;
  return (
    <>
      <Card
        title="Phone formatting & blacklist"
        sub="Last 10 digits per row; Blacklist Alliance bulk lookup matches your n8n HTTP node."
        action={
          <Button variant="cta" disabled={pipelineBusy} onClick={onRun} className="gap-2">
            <RefreshCw className={cn("h-4 w-4 shrink-0", pipelineBusy && "animate-spin")} />
            {pipelineBusy ? "Running…" : "Run full pipeline"}
          </Button>
        }
      >
        {!blacklistConfigured && (
          <NotConnectedNotice
            description="Add BLACKLIST_ALLIANCE_API_KEY to .env or .env.local (same value as the ?key= parameter from your n8n HTTP node — not copied into git). Restart npm run dev after saving."
          />
        )}
        {s ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <Stat label="Uploaded rows" value={s.uploaded} />
            <Stat label="Invalid phone" value={s.invalidPhone} />
            <Stat label="Blacklist removed" value={s.blacklistedRemoved} />
            <Stat label="After blacklist" value={s.afterBlacklist} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Run the pipeline to see blacklist results (steps 4–5 reuse the same run).</p>
        )}
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-muted/15 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value.toLocaleString()}</div>
    </div>
  );
}

function Step4ShortenAddresses({ pipelineResult }: { pipelineResult: AudiencePipelineResult | null }) {
  const s = pipelineResult?.stats;
  return (
    <Card title="Shorten addresses" sub="Ports the n8n “Adjust address length” JavaScript (21-char smart trim + abbreviations).">
      {s ? (
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border border-border bg-muted/15 px-3 py-2">
            <span className="text-muted-foreground">Rows shortened in-process: </span>
            <span className="font-semibold tabular-nums">{s.afterBlacklist.toLocaleString()}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Original CSV addresses are rewritten before affiliate URLs are generated (same ordering as n8n before Assign Drop ID).
          </p>
        </div>
      ) : (
        <NotConnectedNotice description="Run the pipeline from step 3 to populate address normalization counts." />
      )}
      <div className="mt-4 flex items-center gap-2">
        <Button variant="cta-secondary" disabled={!pipelineResult?.rows?.length} onClick={() => pipelineResult && downloadProcessedCsv(pipelineResult.rows)}>
          <Download />Download processed sample
        </Button>
      </div>
    </Card>
  );
}

function Step5ValidatorEnrichment({ pipelineResult }: { pipelineResult: AudiencePipelineResult | null }) {
  const s = pipelineResult?.stats;
  return (
    <>
      <Card
        title="Palisade prepop validation"
        sub="POST https://api.palisade.ai/checkout/prepop/v2/validate/batch — merges fixed URLs like your n8n Validation node."
      >
        {s ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <Stat label="Rows validated" value={s.prepopValidated} />
            <Stat label="Batch errors" value={s.prepopBatchErrors} />
            <Stat label="Secondary URLs built" value={s.secondaryLinkBuilt} />
          </div>
        ) : (
          <NotConnectedNotice description="Run the pipeline from step 3 first." />
        )}
        {pipelineResult?.sampleRows?.length ? (
          <div className="mt-4 rounded-lg border border-border overflow-hidden">
            <div className="bg-muted/40 px-3 py-2 text-xs font-medium">Sample rows (subset)</div>
            <div className="overflow-x-auto max-h-56">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-2 py-1.5 font-medium">Phone</th>
                    <th className="px-2 py-1.5 font-medium">Fixed URL</th>
                  </tr>
                </thead>
                <tbody>
                  {pipelineResult.sampleRows.slice(0, 8).map((r, i) => (
                    <tr key={i} className="border-b border-border/80">
                      <td className="px-2 py-1.5 font-mono whitespace-nowrap">{r.phone}</td>
                      <td className="px-2 py-1.5 max-w-[420px] truncate" title={r.actual_link_with_prepop}>{r.actual_link_with_prepop ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Card>
    </>
  );
}

function Step6Creative() {
  const [body, setBody] = useState("Hi {{fname}} — your free {{offer}} estimate is ready. Tap to confirm: {{actual_link_with_prepop}}. Reply STOP to opt out.");
  const variables = Array.from(body.matchAll(/{{(\w+)}}/g)).map((m) => m[1]);
  const known = ["fname", "lname", "name", "phone", "address", "city", "state", "actual_link_with_prepop", "offer", "creative"];
  const missing = variables.filter((v) => !known.includes(v));
  return (
    <>
      <Card title="Creative" sub="Template placeholders only — Klaviyo send is not wired yet.">
        <NotConnectedNotice description="SMS creative preview + Klaviyo payload assembly will connect once the sending APIs are restored." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <Field label="Variant A">
              <textarea className={cn(inputCls, "h-28 py-2 resize-none")} value={body} onChange={(e) => setBody(e.target.value)} />
            </Field>
            <div className="flex items-center justify-between mt-2 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {variables.map((v) => (
                  <Badge key={v} tone={known.includes(v) ? "primary" : "destructive"}>{`{{${v}}}`}</Badge>
                ))}
              </div>
              <div className={cn("tabular-nums", body.length > 160 ? "text-destructive" : "text-muted-foreground")}>{body.length}/160</div>
            </div>
            {missing.length > 0 && (
              <div className="mt-2 text-xs text-destructive flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" />Unknown variables: {missing.join(", ")}</div>
            )}
          </div>
          <div>
            <Field label="Variant B (A/B test)">
              <textarea className={cn(inputCls, "h-28 py-2 resize-none")} defaultValue="{{fname}}, quick check — finish your {{offer}} request here: {{actual_link_with_prepop}}. Reply STOP to opt out." />
            </Field>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <NotConnectedButton variant="cta" integration="Creative Generator API"><Wand2 />Generate creative</NotConnectedButton>
          <NotConnectedButton variant="cta-secondary" integration="Creative Generator API">Save creative</NotConnectedButton>
        </div>
      </Card>
    </>
  );
}

function Step7FinalReview({ form, pipelineResult }: { form: Form; pipelineResult: AudiencePipelineResult | null }) {
  const s = pipelineResult?.stats;
  const sendable = s?.afterBlacklist ?? 0;
  return (
    <>
      <Card title="Final audience review" sub="Uses live pipeline counts when available.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <Row k="Platform" v={`${form.platform} (send stubbed)`} />
          <Row k="Drop ID" v={<span className="font-mono text-xs">{form.dropId || "—"}</span>} />
          <Row k="Send number" v={`Send ${form.sendNumber}`} />
          <Row k="Scheduled" v={form.scheduledAt || "Immediate"} />
          <Row k="Window" v={`${form.windowStart} – ${form.windowEnd}`} />
          <Row k="Timezone" v={form.timezone} />
          <Row k="Pipeline rows uploaded" v={s ? String(s.uploaded) : "—"} />
          <Row k="Invalid phones" v={s ? String(s.invalidPhone) : "—"} />
          <Row k="Blacklist removed" v={s ? String(s.blacklistedRemoved) : "—"} />
          <Row k="Rows after cleaning" v={s ? String(sendable) : "—"} />
          <Row k="Palisade validated" v={s ? String(s.prepopValidated) : "—"} />
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button variant="cta-secondary" disabled={!pipelineResult?.rows?.length} onClick={() => pipelineResult && downloadProcessedCsv(pipelineResult.rows)}>
            <Download />Download processed CSV
          </Button>
        </div>
      </Card>
      <div className="rounded-xl border border-warning/20 bg-warning/10 p-4 text-sm flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
        <div>
          <div className="font-semibold text-warning">Review before scheduling</div>
          <p className="text-foreground mt-1">Klaviyo list creation, profile import, and campaign send from your n8n flow are intentionally disabled until API keys work again.</p>
        </div>
      </div>
    </>
  );
}

function Step8Schedule({ form, pipelineResult }: { form: Form; pipelineResult: AudiencePipelineResult | null }) {
  const sendable = pipelineResult?.stats.afterBlacklist;
  return (
    <>
      <Card title="Schedule via Klaviyo" sub="Stubbed — nothing is posted to Klaviyo from this app yet.">
        <div className="space-y-3 text-sm">
          <Row k="Platform" v={form.platform} />
          <Row k="Drop ID" v={<span className="font-mono text-xs">{form.dropId || "—"}</span>} />
          <Row k="Send" v={`Send ${form.sendNumber}`} />
          <Row k="Send type" v={form.sendType} />
          <Row k="Scheduled at" v={form.scheduledAt || "Immediate"} />
          <Row k="Sending window" v={`${form.windowStart} – ${form.windowEnd}`} />
          <Row k="Timezone" v={form.timezone} />
          <Row k="Cleaned audience (approx)" v={sendable != null ? sendable.toLocaleString() : "—"} />
        </div>
        <NotConnectedNotice
          className="mt-4"
          description="Wire KLAVIYO_API_KEY / SMS APIs later to recreate Create List → Bulk Import → Subscribe → Campaign → Send jobs from your workflow."
        />
      </Card>
    </>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-foreground">{v}</span>
    </div>
  );
}

function csvEscape(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function downloadProcessedCsv(rows: PipelineRow[]) {
  const headers = [
    "phone",
    "fname",
    "lname",
    "email",
    "address_line_1",
    "city",
    "state",
    "zip_code",
    "drop_id",
    "Source",
    "Campaign",
    "Medium",
    "affiliate_prepop_url_raw",
    "actual_link_with_prepop",
    "secondary_prepop_url",
    "validation_errors",
    "validation_fixes",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => csvEscape(String((r as Record<string, unknown>)[h] ?? "")))
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sms-autopilot-processed.csv";
  a.click();
  URL.revokeObjectURL(url);
}
