import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Button } from "@/components/ui/button";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { fmtNum } from "@/products/autopilot/lib/format";
import { parseCsv } from "@/products/autopilot/lib/audience-csv";
import { SUPABASE_SQL_EDITOR } from "@/products/autopilot/lib/supabase-setup-hint";
import {
  runBlacklistCheckFn,
  processCleanRowsFn,
  runPrepopValidationFn,
  runCreativeFn,
  saveAudienceFn,
  getCampaignsFn,
  deleteCampaignFn,
  STATIC_SOURCE,
  STATIC_CAMPAIGN,
  STATIC_MEDIUM,
  type BlacklistCheckResult,
  type ProcessingResult,
  type PrepopValidationResult,
  type CreativeResult,
  type CampaignUploadRow,
} from "@/products/autopilot/pipeline-server";
import {
  ChevronDown, PlusCircle, Download, Upload,
  CheckCircle2, XCircle, AlertTriangle, Loader2, ArrowRight, Tag, Save, Megaphone, Trash2,
} from "lucide-react";

export const Route = createFileRoute("/apps/autopilot/campaigns")({
  head: () => ({
    meta: [
      { title: "Campaigns — SMS Auto-Pilot" },
      { name: "description", content: "All SMS campaigns across active sequences, drop IDs, and Klaviyo schedules." },
    ],
  }),
  component: CampaignsPage,
});

type Step = "upload" | "preview" | "blacklist" | "clean" | "processed" | "prepop" | "creative";

const STEP_LABELS: Record<Step, string> = {
  upload: "Upload CSV",
  preview: "Preview",
  blacklist: "Blacklist Check",
  clean: "Clean Audience",
  processed: "Address & Values",
  prepop: "Prepop Validated",
  creative: "Creative",
};
const STEP_ORDER: Step[] = ["upload", "preview", "blacklist", "clean", "processed", "prepop", "creative"];

function StepBar({ current }: { current: Step }) {
  const ci = STEP_ORDER.indexOf(current);
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium flex-wrap">
      {STEP_ORDER.map((s, i) => (
        <div key={s} className="flex items-center gap-1.5">
          <div className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shrink-0
            ${s === current ? "bg-primary text-white" : i < ci ? "bg-green-500 text-white" : "bg-muted text-muted-foreground"}`}>
            {i < ci ? "✓" : i + 1}
          </div>
          <span className={s === current ? "text-foreground" : i < ci ? "text-green-600" : "text-muted-foreground"}>
            {STEP_LABELS[s]}
          </span>
          {i < STEP_ORDER.length - 1 && <span className="text-muted-foreground">›</span>}
        </div>
      ))}
    </div>
  );
}

function CampaignsPage() {
  // Real campaigns from Supabase
  const [campaignList, setCampaignList] = useState<CampaignUploadRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  // Delete campaign state
  const [deleteTarget, setDeleteTarget] = useState<CampaignUploadRow | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  function refreshCampaigns() {
    setListLoading(true);
    getCampaignsFn()
      .then(setCampaignList)
      .catch((e) => setListError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setListLoading(false));
  }

  useEffect(() => { refreshCampaigns(); }, []);

  async function confirmDeleteCampaign() {
    if (!deleteTarget) return;
    setDeleting(true); setDeleteError("");
    try {
      await deleteCampaignFn({ data: { id: deleteTarget.id } });
      setDeleteTarget(null);
      setDeleteConfirmText("");
      refreshCampaigns();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("upload");

  // CSV state
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);

  // Blacklist state
  const [blRunning, setBlRunning] = useState(false);
  const [blResult, setBlResult] = useState<BlacklistCheckResult | null>(null);

  // Processing state
  const [procRunning, setProcRunning] = useState(false);
  const [procResult, setProcResult] = useState<ProcessingResult | null>(null);

  // Prepop validation state
  const [prepopRunning, setPrepopRunning] = useState(false);
  const [prepopResult, setPrepopResult] = useState<PrepopValidationResult | null>(null);

  // Creative state
  const [creativeRunning, setCreativeRunning] = useState(false);
  const [creativeResult, setCreativeResult] = useState<CreativeResult | null>(null);

  // Save state
  const [campaignName, setCampaignName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function reset() {
    setStep("upload");
    setCsvText(""); setFileName("");
    setPreviewRows([]); setPreviewHeaders([]);
    setBlRunning(false); setBlResult(null);
    setProcRunning(false); setProcResult(null);
    setPrepopRunning(false); setPrepopResult(null);
    setCreativeRunning(false); setCreativeResult(null);
    setCampaignName(""); setSaving(false); setSaved(false); setSaveError("");
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setCsvText(text);
      const { headers, rows } = parseCsv(text);
      setPreviewHeaders(headers);
      setPreviewRows(rows.slice(0, 10));
      setStep("preview");
    };
    reader.readAsText(file);
  }

  async function runBlacklist() {
    if (!csvText) return;
    setBlRunning(true); setError("");
    try {
      const res = await runBlacklistCheckFn({ data: { csvText } });
      setBlResult(res);
      setStep("blacklist");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setBlRunning(false);
    }
  }

  function removeSuppressedAndContinue() {
    if (!blResult) return;
    setStep("clean");
  }

  async function runProcessing() {
    if (!blResult || !csvText) return;
    const cleanPhones = blResult.rows.filter((r) => r.status === "clean").map((r) => r.phone);
    setProcRunning(true); setError("");
    try {
      const res = await processCleanRowsFn({ data: { csvText, cleanPhones } });
      setProcResult(res);
      setStep("processed");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setProcRunning(false);
    }
  }

  async function runPrepop() {
    if (!procResult) return;
    setPrepopRunning(true); setError("");
    try {
      const res = await runPrepopValidationFn({ data: { rows: procResult.rows } });
      setPrepopResult(res);
      setStep("prepop");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prepop validation failed");
    } finally {
      setPrepopRunning(false);
    }
  }

  async function runCreative() {
    if (!prepopResult) return;
    setCreativeRunning(true); setError("");
    try {
      const rows = prepopResult.rows.map((r) => ({
        phone: r.phone,
        offer_type: r.offer_type ?? "",
      }));
      const res = await runCreativeFn({ data: { rows } });
      setCreativeResult(res);
      setStep("creative");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Creative generation failed");
    } finally {
      setCreativeRunning(false);
    }
  }

  async function saveAudience() {
    if (!procResult || !blResult) return;
    if (!campaignName.trim()) { setSaveError("Please enter a campaign name."); return; }
    setSaving(true); setSaveError("");

    // Merge prepop PIIs → then merge creatives → build final rows
    const withPrepop = prepopResult
      ? procResult.rows.map((r, i) => {
          const p = prepopResult.rows[i];
          if (!p) return r;
          return {
            ...r,
            fname: p.fname_after,
            lname: p.lname_after,
            adjusted_address: p.address_after,
            city: p.city_after,
            state: p.state_after,
            zip: p.zip_after,
          };
        })
      : procResult.rows;

    const rowsToSave = creativeResult
      ? withPrepop.map((r, i) => ({
          ...r,
          creative: creativeResult.rows[i]?.creative ?? "",
        }))
      : withPrepop;

    try {
      await saveAudienceFn({
        data: {
          name: campaignName.trim(),
          blTotal: blResult.total,
          blClean: blResult.clean,
          blSuppressed: blResult.suppressed,
          rows: rowsToSave,
        },
      });
      setSaved(true);
      refreshCampaigns();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const cleanRows = blResult?.rows.filter((r) => r.status === "clean") ?? [];
  const suppressedRows = blResult?.rows.filter((r) => r.status === "suppressed") ?? [];

  return (
    <>
      <PageHeader
        title="Campaigns"
        subtitle={
          listLoading ? "Loading campaigns…"
          : listError ? "Could not load campaigns — check Supabase credentials."
          : campaignList.length === 0 ? "No campaigns saved yet. Connect Supabase to persist uploads, or click New campaign to run the wizard locally."
          : `${campaignList.length} campaign${campaignList.length > 1 ? "s" : ""}. ${fmtNum(campaignList.reduce((s, c) => s + c.clean, 0))} sendable contacts total.`
        }
        action={
          <>
            <NotConnectedButton variant="cta-secondary" integration="CSV export"><Download />Export CSV</NotConnectedButton>
            <Button type="button" variant="cta" onClick={() => { reset(); setOpen(true); }}>
              <PlusCircle />New campaign
            </Button>
          </>
        }
      />

      <div className="px-6 flex items-center gap-2 pb-3">
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All statuses<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All platforms<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All sequences<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">Last 30 days<ChevronDown /></NotConnectedButton>
      </div>

      <div className="px-6 pb-10">
        {/* Loading */}
        {listLoading && (
          <div className="rounded-xl border border-border bg-card p-8 flex items-center justify-center gap-3 text-muted-foreground text-sm">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            Loading campaigns…
          </div>
        )}

        {/* Error */}
        {!listLoading && listError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5 text-sm text-destructive space-y-2">
            <p><strong>Error:</strong> {listError}</p>
            {listError.includes("missing") && (
              <p className="text-xs text-muted-foreground">
                <a href={SUPABASE_SQL_EDITOR} target="_blank" rel="noreferrer" className="text-primary underline">
                  Open Supabase SQL Editor
                </a>
                {" "}→ paste contents of <code className="font-mono bg-muted px-1 rounded">supabase/setup-new-project.sql</code> → Run.
              </p>
            )}
          </div>
        )}

        {/* Empty state */}
        {!listLoading && !listError && campaignList.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 flex flex-col items-center gap-3 text-center">
            <Megaphone className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="text-sm font-semibold">No campaigns yet</p>
              <p className="text-xs text-muted-foreground mt-1">Upload a CSV and save it to create your first campaign.</p>
            </div>
          </div>
        )}

        {/* Real data table */}
        {!listLoading && !listError && campaignList.length > 0 && (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="text-left font-medium px-4 h-10">Campaign name</th>
                  <th className="text-left font-medium px-4">Source</th>
                  <th className="text-left font-medium px-4">Medium</th>
                  <th className="text-left font-medium px-4">Status</th>
                  <th className="text-right font-medium px-4">Uploaded</th>
                  <th className="text-right font-medium px-4">Sendable</th>
                  <th className="text-right font-medium px-4">Suppressed</th>
                  <th className="text-left font-medium px-4">Created</th>
                  <th className="px-4"></th>
                </tr>
              </thead>
              <tbody>
                {campaignList.map((c) => (
                  <tr key={c.id} className="border-t border-border hover:bg-muted/40 transition-colors group">
                    <td className="px-4 h-12 text-sm font-medium text-foreground">{c.name}</td>
                    <td className="px-4 text-xs font-mono text-muted-foreground">{c.source ?? "—"}</td>
                    <td className="px-4 text-xs font-mono text-muted-foreground">{c.medium ?? "—"}</td>
                    <td className="px-4"><Badge tone="primary">Uploaded</Badge></td>
                    <td className="px-4 text-right tabular-nums text-sm">{fmtNum(c.total)}</td>
                    <td className="px-4 text-right tabular-nums text-sm text-green-700 font-medium">{fmtNum(c.clean)}</td>
                    <td className="px-4 text-right tabular-nums text-sm text-red-600">{fmtNum(c.suppressed)}</td>
                    <td className="px-4 text-sm text-muted-foreground tabular-nums">
                      {new Date(c.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="px-4">
                      <button
                        onClick={() => { setDeleteTarget(c); setDeleteConfirmText(""); setDeleteError(""); }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-600"
                        title="Delete campaign"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ═══════════════ Delete Confirmation Dialog ═══════════════ */}
      <Dialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) { setDeleteTarget(null); setDeleteConfirmText(""); setDeleteError(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-4 w-4" /> Delete campaign
            </DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong> and all {fmtNum(deleteTarget?.total ?? 0)} associated contacts. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-foreground">Type <strong className="font-mono">delete campaign</strong> to confirm:</p>
            <Input
              placeholder="delete campaign"
              value={deleteConfirmText}
              onChange={(e) => { setDeleteConfirmText(e.target.value); setDeleteError(""); }}
              disabled={deleting}
              className="font-mono"
            />
            {deleteError && <p className="text-xs text-destructive">{deleteError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" disabled={deleting} onClick={() => { setDeleteTarget(null); setDeleteConfirmText(""); }}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={deleteConfirmText !== "delete campaign" || deleting}
                onClick={confirmDeleteCampaign}
              >
                {deleting ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Deleting…</> : "Delete permanently"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ New Campaign Dialog ═══════════════ */}
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
        <DialogContent className="max-w-5xl w-full max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Campaign</DialogTitle>
            <DialogDescription>
              {step === "upload" && "Upload your audience CSV to begin."}
              {step === "preview" && `${fileName} · first 10 rows shown — confirm your data looks right.`}
              {step === "blacklist" && `Blacklist Alliance check complete for ${blResult?.total ?? 0} numbers.`}
              {step === "clean" && `${cleanRows.length} clean records ready — ${suppressedRows.length} suppressed removed.`}
              {step === "processed" && `Address adjustment & static values applied to ${procResult?.total ?? 0} records.`}
              {step === "prepop" && `Palisade prepop validation complete — ${prepopResult?.updated ?? 0} record${(prepopResult?.updated ?? 0) !== 1 ? "s" : ""} updated.`}
              {step === "creative" && `Creative generated for ${creativeResult?.success ?? 0} of ${creativeResult?.total ?? 0} records.`}
            </DialogDescription>
          </DialogHeader>

          <StepBar current={step} />

          {/* ── Step 1: Upload ── */}
          {step === "upload" && (
            <div
              className="border-2 border-dashed border-border rounded-xl p-12 flex flex-col items-center gap-4 cursor-pointer hover:border-primary/60 hover:bg-muted/30 transition-colors"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            >
              <Upload className="h-10 w-10 text-muted-foreground" />
              <div className="text-center">
                <p className="text-sm font-semibold">Drop your CSV here or click to browse</p>
                <p className="text-xs text-muted-foreground mt-1">Needs a phone column. Up to 5,000 rows per blacklist check.</p>
              </div>
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            </div>
          )}

          {/* ── Step 2: Preview ── */}
          {step === "preview" && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      {previewHeaders.map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, i) => (
                      <tr key={i} className="border-t border-border hover:bg-muted/30">
                        {previewHeaders.map((h) => (
                          <td key={h} className="px-3 py-2 whitespace-nowrap max-w-[160px] truncate">{row[h] ?? "—"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" onClick={() => { setStep("upload"); if (fileRef.current) fileRef.current.value = ""; }}>
                  ← Re-upload
                </Button>
                <Button variant="cta" disabled={blRunning} onClick={runBlacklist}>
                  {blRunning ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Running blacklist check…</> : <>Run Blacklist Check <ArrowRight className="h-3.5 w-3.5" /></>}
                </Button>
              </div>
              {error && <p className="text-xs text-destructive">{error}</p>}
            </div>
          )}

          {/* ── Step 3: Blacklist Results ── */}
          {step === "blacklist" && blResult && (
            <div className="space-y-4">
              {/* Summary cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="Total uploaded" value={blResult.total} />
                <StatCard label="Clean / sendable" value={blResult.clean} tone="green" />
                <StatCard label="Suppressed" value={blResult.suppressed} tone="red" />
                <StatCard label="Invalid / errors" value={blResult.invalid + blResult.apiErrors} tone="amber" />
              </div>

              {blResult.noApiKey && <ApiKeyWarning />}

              {/* Per-row table */}
              <div className="overflow-x-auto rounded-lg border border-border max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      {["#", "Name", "Phone (raw)", "Phone (clean)", "Status"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {blResult.rows.map((row, i) => (
                      <tr key={i} className={`border-t border-border ${row.status === "suppressed" ? "bg-red-50/60" : ""}`}>
                        <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{row.name}</td>
                        <td className="px-3 py-2 font-mono text-muted-foreground">{row.rawPhone}</td>
                        <td className="px-3 py-2 font-mono">{row.phone || "—"}</td>
                        <td className="px-3 py-2"><StatusBadge status={row.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {blResult.suppressed > 0
                    ? `${blResult.suppressed} suppressed record${blResult.suppressed > 1 ? "s" : ""} will be removed.`
                    : "No suppressed records found."}
                </p>
                <Button variant="cta" onClick={removeSuppressedAndContinue}>
                  Remove suppressed &amp; continue <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 4: Clean Audience ── */}
          {step === "clean" && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard label="Clean records" value={cleanRows.length} tone="green" />
                <StatCard label="Removed (suppressed)" value={suppressedRows.length} tone="red" />
                <StatCard label="Total uploaded" value={blResult?.total ?? 0} />
              </div>

              {/* Clean rows table */}
              <div className="overflow-x-auto rounded-lg border border-border max-h-52 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      {["#", "Name", "Phone"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cleanRows.map((row, i) => (
                      <tr key={i} className="border-t border-border hover:bg-muted/20">
                        <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{row.name}</td>
                        <td className="px-3 py-2 font-mono">{row.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* What will be applied */}
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Tag className="h-4 w-4 text-primary" />
                  Values that will be applied (from n8n workflow)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: "Source", value: STATIC_SOURCE, desc: "Affiliate identifier" },
                    { label: "Campaign", value: STATIC_CAMPAIGN, desc: "R-CPL offer code" },
                    { label: "Medium", value: STATIC_MEDIUM, desc: "Traffic channel" },
                  ].map(({ label, value, desc }) => (
                    <div key={label} className="rounded-lg border border-border bg-card p-3">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
                      <div className="text-base font-bold font-mono mt-0.5">{value}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{desc}</div>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Address adjustment</div>
                  <p className="text-xs text-foreground">Street types abbreviated (Street → St, Avenue → Ave, …), state names expanded to 2-letter codes, addresses trimmed to ≤21 chars for SMS compliance — matching the n8n <em>Adjust address length</em> node.</p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                {error && <p className="text-xs text-destructive">{error}</p>}
                <div className="flex gap-2 ml-auto">
                  <Button variant="outline" size="sm" onClick={() => setStep("blacklist")}>← Back</Button>
                  <Button variant="cta" disabled={procRunning} onClick={runProcessing}>
                    {procRunning
                      ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Processing…</>
                      : <>Apply &amp; adjust addresses <ArrowRight className="h-3.5 w-3.5" /></>}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 5: Address & Values ── */}
          {step === "processed" && procResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard label="Records ready" value={procResult.total} tone="green" />
                <StatCard label="Addresses shortened" value={procResult.addressesAdjusted} />
                <StatCard label="Suppressed removed" value={suppressedRows.length} tone="red" />
              </div>

              <div className="overflow-x-auto rounded-lg border border-border max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      {["#", "Name", "Phone", "Original Address", "Adjusted Address", "City", "St", "Zip", "Source", "Campaign", "Medium"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {procResult.rows.map((row, i) => (
                      <tr key={i} className="border-t border-border hover:bg-muted/20">
                        <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-medium whitespace-nowrap">{[row.fname, row.lname].filter(Boolean).join(" ") || "—"}</td>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">{row.phone}</td>
                        <td className="px-3 py-2 text-muted-foreground max-w-[120px] truncate" title={row.raw_address}>{row.raw_address || "—"}</td>
                        <td className="px-3 py-2 max-w-[110px] truncate" title={row.adjusted_address}>
                          {row.adjusted_address !== row.raw_address
                            ? <span className="text-primary font-medium">{row.adjusted_address || "—"}</span>
                            : <span>{row.adjusted_address || "—"}</span>}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.city || "—"}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.state || "—"}</td>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">{row.zip || "—"}</td>
                        <td className="px-3 py-2 font-mono text-green-700">{row.source}</td>
                        <td className="px-3 py-2 font-mono text-blue-700">{row.campaign}</td>
                        <td className="px-3 py-2 font-mono text-purple-700">{row.medium}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => setStep("clean")}>← Back</Button>
                <Button variant="cta" disabled={prepopRunning} onClick={runPrepop}>
                  {prepopRunning
                    ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Running Palisade prepop…</>
                    : <>Run Prepop Validation <ArrowRight className="h-3.5 w-3.5" /></>}
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 6: Prepop Validated ── */}
          {step === "prepop" && prepopResult && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard label="Total validated" value={prepopResult.total} tone="green" />
                <StatCard label="PIIs updated by Palisade" value={prepopResult.updated} tone={prepopResult.updated > 0 ? "amber" : undefined} />
                <StatCard label="No changes" value={prepopResult.total - prepopResult.updated} />
              </div>

              {prepopResult.noApiKey && (
                <div className="flex gap-2 items-start rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>No Palisade API key.</strong> Add{" "}
                    <code className="font-mono bg-amber-100 px-1 rounded">PALISADE_API_KEY</code> to{" "}
                    <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> for live validation.
                    Showing unvalidated data below.
                  </span>
                </div>
              )}

              {/* Per-row diff table */}
              <div className="overflow-x-auto rounded-lg border border-border max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">#</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Phone</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Offer Type</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">First name</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Last name</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Address</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">City</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">State</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Zip</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prepopResult.rows.map((row, i) => (
                      <tr key={i} className={`border-t border-border ${row.changed ? "bg-amber-50/60" : "hover:bg-muted/20"}`}>
                        <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-mono">{row.phone}</td>
                        <td className="px-3 py-2 text-muted-foreground">{row.offer_type || "—"}</td>
                        <DiffCell before={row.fname_before} after={row.fname_after} />
                        <DiffCell before={row.lname_before} after={row.lname_after} />
                        <DiffCell before={row.address_before} after={row.address_after} />
                        <DiffCell before={row.city_before} after={row.city_after} />
                        <DiffCell before={row.state_before} after={row.state_after} />
                        <DiffCell before={row.zip_before} after={row.zip_after} />
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.changed
                            ? <span className="inline-flex items-center gap-1 text-amber-700 font-medium"><AlertTriangle className="h-3 w-3" />Updated</span>
                            : <span className="inline-flex items-center gap-1 text-green-700 font-medium"><CheckCircle2 className="h-3 w-3" />No change</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => setStep("processed")} disabled={creativeRunning}>← Back</Button>
                <Button variant="cta" disabled={creativeRunning} onClick={runCreative}>
                  {creativeRunning
                    ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Generating creatives…</>
                    : <>Generate Creative <ArrowRight className="h-3.5 w-3.5" /></>}
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 7: Creative ── */}
          {step === "creative" && creativeResult && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard label="Total" value={creativeResult.total} tone="green" />
                <StatCard label="Generated" value={creativeResult.success} tone="green" />
                <StatCard label="Failed" value={creativeResult.total - creativeResult.success} tone={creativeResult.total - creativeResult.success > 0 ? "red" : undefined} />
              </div>

              {/* Per-row creative table */}
              <div className="overflow-x-auto rounded-lg border border-border max-h-72 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">#</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Phone</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Offer Type</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Creative (SMS text)</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creativeResult.rows.map((row, i) => (
                      <tr key={i} className={`border-t border-border ${!row.success ? "bg-red-50/40" : "hover:bg-muted/20"}`}>
                        <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">{row.phone}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{row.offer_type || "—"}</td>
                        <td className="px-3 py-2 max-w-sm">{row.creative}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.success
                            ? <span className="inline-flex items-center gap-1 text-green-700 font-medium"><CheckCircle2 className="h-3 w-3" />OK</span>
                            : <span className="inline-flex items-center gap-1 text-red-700 font-medium"><XCircle className="h-3 w-3" />Error</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Save with creative */}
              {!saved ? (
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Save className="h-4 w-4 text-primary" />
                    Save to Audience Library
                    <span className="text-xs font-normal text-muted-foreground">(with creatives attached)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Campaign name — e.g. Roof Repair May 2026"
                      value={campaignName}
                      onChange={(e) => { setCampaignName(e.target.value); setSaveError(""); }}
                      className="flex-1 h-8 text-sm"
                      disabled={saving}
                    />
                    <Button variant="cta" size="sm" disabled={saving || !campaignName.trim()} onClick={saveAudience}>
                      {saving ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</> : <>Save {creativeResult.total} contacts</>}
                    </Button>
                  </div>
                  {saveError && <p className="text-xs text-destructive">{saveError}</p>}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  {creativeResult.total} contacts saved with creatives. Check <strong>Audience Library</strong>.
                </div>
              )}

              <div className="flex justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => setStep("prepop")} disabled={saving}>← Back</Button>
                <Button variant="outline" size="sm" onClick={() => { setOpen(false); reset(); }}>
                  {saved ? "Close" : "Skip & close"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Small reusable sub-components ────────────────────────────────────────────

function StatCard({ label, value, tone }: { label: string; value: number; tone?: "green" | "red" | "amber" }) {
  const toneMap = {
    green: "border-green-200 bg-green-50 text-green-700",
    red: "border-red-200 bg-red-50 text-red-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
  };
  const base = tone ? toneMap[tone] : "border-border bg-muted/30 text-foreground";
  return (
    <div className={`rounded-lg border p-3 text-center ${base}`}>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className={`text-[11px] uppercase tracking-wide mt-0.5 ${tone ? "" : "text-muted-foreground"}`}>{label}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "clean") return <span className="inline-flex items-center gap-1 text-green-700 font-medium"><CheckCircle2 className="h-3 w-3" />Clean</span>;
  if (status === "suppressed") return <span className="inline-flex items-center gap-1 text-red-700 font-medium"><XCircle className="h-3 w-3" />Suppressed</span>;
  if (status === "invalid") return <span className="inline-flex items-center gap-1 text-amber-700 font-medium"><AlertTriangle className="h-3 w-3" />Invalid phone</span>;
  return <span className="inline-flex items-center gap-1 text-muted-foreground font-medium"><AlertTriangle className="h-3 w-3" />API error</span>;
}

/** Shows "before → after" when Palisade changed a field, or just the value when unchanged. */
function DiffCell({ before, after }: { before: string; after: string }) {
  const changed = before !== after;
  return (
    <td className="px-3 py-2 max-w-[120px]">
      {changed ? (
        <span className="flex flex-col gap-0.5">
          <span className="text-muted-foreground line-through truncate" title={before}>{before || "—"}</span>
          <span className="text-amber-700 font-medium truncate" title={after}>{after || "—"}</span>
        </span>
      ) : (
        <span className="truncate" title={before}>{before || "—"}</span>
      )}
    </td>
  );
}

function ApiKeyWarning() {
  return (
    <div className="flex gap-2 items-start rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
      <span>
        <strong>No API key configured.</strong> Set{" "}
        <code className="font-mono bg-amber-100 px-1 rounded">BLACKLIST_ALLIANCE_API_KEY</code> in{" "}
        <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> and restart{" "}
        <code className="font-mono bg-amber-100 px-1 rounded">npm run dev</code>.
      </span>
    </div>
  );
}
