import { useState, useEffect } from "react";
import { format, parseISO, subDays } from "date-fns";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useClients } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import type { CustomReportConfig } from "@/products/analyst/lib/report-types";
import { REPORT_METRICS, REPORT_PRESETS } from "@/products/analyst/lib/report-types";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar as CalendarIcon, FileBarChart, Sparkles } from "lucide-react";
import { cn } from "@/products/analyst/lib/utils";
import type { DateRange } from "react-day-picker";

const VERTICALS = ["All", "Auto", "Solar", "Insurance", "Home Services", "Healthcare", "Retail", "Fintech"];
const STATUSES = ["All", "Healthy", "Warning", "Critical"];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (report: { id: number; title: string }) => void;
  csvDateRange?: { from: string; to: string };
};

const defaultConfig = (csvDateRange?: { from: string; to: string }): CustomReportConfig => {
  const to = csvDateRange ? parseISO(csvDateRange.to) : new Date();
  const from = csvDateRange ? parseISO(csvDateRange.from) : subDays(to, 29);
  return {
    title: "",
    description: "",
    dateFrom: format(from, "yyyy-MM-dd"),
    dateTo: format(to, "yyyy-MM-dd"),
    format: "csv",
    metrics: ["messagesSent", "deliveryRate", "ctr", "stopRate", "netProfit"],
    groupBy: "campaign",
    sections: {
      kpiSummary: true,
      campaigns: true,
      phoneNumbers: false,
      platforms: false,
      creatives: false,
    },
    filters: { vertical: "All", status: "All" },
  };
};

export function CustomReportDialog({ open, onOpenChange, onCreated, csvDateRange }: Props) {
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<CustomReportConfig>(() => defaultConfig(csvDateRange));
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => ({
    from: csvDateRange ? parseISO(csvDateRange.from) : subDays(new Date(), 29),
    to: csvDateRange ? parseISO(csvDateRange.to) : new Date(),
  }));
  const [saving, setSaving] = useState(false);
  const { data: clients = [] } = useClients();
  const qc = useQueryClient();

  useEffect(() => {
    if (!open) {
      setStep(0);
      setConfig(defaultConfig(csvDateRange));
      setDateRange({
        from: csvDateRange ? parseISO(csvDateRange.from) : subDays(new Date(), 29),
        to: csvDateRange ? parseISO(csvDateRange.to) : new Date(),
      });
    }
  }, [open, csvDateRange]);

  const applyPreset = (presetId: string) => {
    const preset = REPORT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setConfig((c) => ({
      ...c,
      title: c.title || preset.name,
      metrics: [...preset.metrics],
      sections: { ...preset.sections },
      groupBy: "groupBy" in preset && preset.groupBy ? (preset.groupBy as CustomReportConfig["groupBy"]) : c.groupBy,
    }));
    toast.success(`Applied "${preset.name}" template`);
  };

  const toggleMetric = (id: string, checked: boolean) => {
    setConfig((c) => ({
      ...c,
      metrics: checked ? [...c.metrics, id] : c.metrics.filter((m) => m !== id),
    }));
  };

  const handleCreate = async (downloadNow: boolean) => {
    if (!config.title.trim()) {
      toast.error("Enter a report name");
      return;
    }
    if (!config.sections.campaigns && !config.sections.kpiSummary && !config.sections.phoneNumbers && !config.sections.platforms && !config.sections.creatives) {
      toast.error("Select at least one section to include");
      return;
    }
    setSaving(true);
    try {
      const report = await api.createCustomReport({
        ...config,
        title: config.title.trim(),
        dateFrom: dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : config.dateFrom,
        dateTo: dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : config.dateTo,
      });
      toast.success(`Report "${report.title}" created`);
      void qc.invalidateQueries({ queryKey: ["reports"] });
      onCreated?.(report);
      if (downloadNow) {
        const content = await api.downloadReport(report.id, config.format);
        const mime = config.format === "json" ? "application/json" : config.format === "pdf" ? "application/pdf" : "text/csv";
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${config.title.replace(/\s+/g, "-").toLowerCase()}.${config.format}`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Downloaded as ${config.format.toUpperCase()}`);
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create report");
    } finally {
      setSaving(false);
    }
  };

  const dateLabel =
    dateRange?.from && dateRange?.to
      ? `${format(dateRange.from, "MMM d")} – ${format(dateRange.to, "MMM d, yyyy")}`
      : "Select date range";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileBarChart className="h-5 w-5 text-primary" />
            Create custom report
          </DialogTitle>
          <DialogDescription>
            Step {step + 1} of 3 — {step === 0 ? "Template & basics" : step === 1 ? "Metrics & sections" : "Filters & export"}
          </DialogDescription>
        </DialogHeader>

        {step === 0 && (
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs text-muted-foreground">Quick start templates</Label>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {REPORT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className="text-left rounded-md border border-border p-3 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      {p.name}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{p.description}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="report-title">Report name</Label>
              <Input
                id="report-title"
                placeholder="e.g. Q1 Retail Performance"
                value={config.title}
                onChange={(e) => setConfig((c) => ({ ...c, title: e.target.value }))}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="report-desc">Description (optional)</Label>
              <Textarea
                id="report-desc"
                placeholder="Who this report is for and what decisions it supports…"
                value={config.description ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, description: e.target.value }))}
                className="mt-1.5 min-h-[64px]"
              />
            </div>
            <div>
              <Label>Date range</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "mt-1.5 w-full flex items-center gap-2 h-9 px-3 rounded-md border border-input bg-card text-sm text-left",
                    )}
                  >
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    {dateLabel}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="range"
                    selected={dateRange}
                    onSelect={(r) => {
                      setDateRange(r);
                      if (r?.from) setConfig((c) => ({ ...c, dateFrom: format(r.from!, "yyyy-MM-dd") }));
                      if (r?.to) setConfig((c) => ({ ...c, dateTo: format(r.to!, "yyyy-MM-dd") }));
                    }}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4 py-2">
            <div>
              <Label className="mb-2 block">Campaign metrics to include</Label>
              <div className="grid grid-cols-2 gap-2">
                {REPORT_METRICS.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 text-sm rounded-md border border-border px-2 py-1.5 hover:bg-accent/30 cursor-pointer">
                    <Checkbox
                      checked={config.metrics.includes(m.id)}
                      onCheckedChange={(v) => toggleMetric(m.id, v === true)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label className="mb-2 block">Report sections</Label>
              <div className="space-y-2">
                {(
                  [
                    ["kpiSummary", "KPI summary (portfolio totals)"],
                    ["campaigns", "Campaign performance table"],
                    ["phoneNumbers", "Phone number reputation"],
                    ["platforms", "Platform comparison"],
                    ["creatives", "Creative performance"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={config.sections[key]}
                      onCheckedChange={(v) =>
                        setConfig((c) => ({
                          ...c,
                          sections: { ...c.sections, [key]: v === true },
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label>Group campaign data by</Label>
              <Select value={config.groupBy} onValueChange={(v) => setConfig((c) => ({ ...c, groupBy: v as CustomReportConfig["groupBy"] }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="campaign">Individual campaign</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="vertical">Vertical</SelectItem>
                  <SelectItem value="platform">Platform</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vertical filter</Label>
                <Select
                  value={config.filters.vertical ?? "All"}
                  onValueChange={(v) => setConfig((c) => ({ ...c, filters: { ...c.filters, vertical: v } }))}
                >
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VERTICALS.map((v) => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status filter</Label>
                <Select
                  value={config.filters.status ?? "All"}
                  onValueChange={(v) => setConfig((c) => ({ ...c, filters: { ...c.filters, status: v } }))}
                >
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Client filter (optional)</Label>
              <Select
                value={config.filters.clientId ? String(config.filters.clientId) : "all"}
                onValueChange={(v) =>
                  setConfig((c) => ({
                    ...c,
                    filters: { ...c.filters, clientId: v === "all" ? undefined : Number(v) },
                  }))
                }
              >
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="All clients" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All clients</SelectItem>
                  {clients.map((cl) => (
                    <SelectItem key={cl.id} value={String(cl.id)}>{cl.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block">Export format</Label>
              <RadioGroup
                value={config.format}
                onValueChange={(v) => setConfig((c) => ({ ...c, format: v as CustomReportConfig["format"] }))}
                className="grid grid-cols-3 gap-2"
              >
                {(["csv", "json", "pdf"] as const).map((f) => (
                  <label
                    key={f}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm cursor-pointer",
                      config.format === f ? "border-primary bg-primary/5" : "border-border",
                    )}
                  >
                    <RadioGroupItem value={f} className="sr-only" />
                    {f.toUpperCase()}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
              <p><span className="font-medium text-foreground">Report:</span> {config.title || "—"}</p>
              <p><span className="font-medium text-foreground">Period:</span> {dateLabel}</p>
              <p><span className="font-medium text-foreground">Metrics:</span> {config.metrics.length} selected</p>
              <p><span className="font-medium text-foreground">Format:</span> {config.format.toUpperCase()}</p>
            </div>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {step > 0 && (
            <CtaButton variant="secondary" type="button" onClick={() => setStep((s) => s - 1)}>Back</CtaButton>
          )}
          <div className="flex-1" />
          {step < 2 ? (
            <CtaButton variant="primary" type="button" onClick={() => setStep((s) => s + 1)} disabled={step === 0 && !config.title.trim()}>
              Continue
            </CtaButton>
          ) : (
            <>
              <CtaButton variant="secondary" type="button" disabled={saving} onClick={() => void handleCreate(false)}>
                Save to library
              </CtaButton>
              <CtaButton variant="primary" type="button" disabled={saving} onClick={() => void handleCreate(true)}>
                {saving ? "Generating…" : "Generate & download"}
              </CtaButton>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
