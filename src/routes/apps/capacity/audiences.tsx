import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Users, Upload, Download, ShieldCheck, FileSpreadsheet, Filter } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import {
  parseCsv,
  toCsv,
  downloadCsv,
  mapCsvRow,
  scrubAudience,
  normalizePhone,
  type ScrubInput,
  type ScrubResult,
} from "@/products/capacity/lib/csv";

export const Route = createFileRoute("/apps/capacity/audiences")({
  head: () => ({ meta: [{ title: "Audiences · Alyson" }] }),
  component: AudiencesPage,
});

const seedAudience: (ScrubInput & { drop: string })[] = [
  { phone: "+17707718047", firstName: "Daniel", lastName: "Craig", city: "Paramus, NJ", status: "active", drop: "CCTX00001494" },
  { phone: "+18106246507", firstName: "Lisa", lastName: "Gillespie", city: "Howell, MI", status: "active", drop: "CCTX00001494" },
  { phone: "+13363036600", firstName: "Kim", lastName: "Mckay", city: "Greensboro, NC", status: "active", drop: "CCTX00001494" },
  { phone: "+14232584108", firstName: "Patricia", lastName: "Thompson", city: "Morristown, TN", status: "active", drop: "CCTX00001495" },
  { phone: "+14232584108", firstName: "Patricia", lastName: "Thompson", city: "Morristown, TN", status: "active", drop: "CCTX00001495" },
  { phone: "+14438220100", firstName: "David", lastName: "Sansbury", city: "Tracys Landing, MD", status: "stop", drop: "CCTX00001495" },
  { phone: "+19542701626", firstName: "Myren", lastName: "Gustafson", city: "Pompano Beach, FL", status: "active", drop: "CCTX00001495" },
  { phone: "+12345219491", firstName: "William", lastName: "Gotschall", city: "East Sparta, OH", status: "attorney threat", drop: "CCTX00001496" },
  { phone: "+15558881212", firstName: "Jane", lastName: "Doe", city: "Austin, TX", status: "active", drop: "CCTX00001496" },
];

const SUPPRESSION = new Set<string>([normalizePhone("+19894139278")]);

type StatusFilter = "all" | "active" | "opt-out" | "litigator";

function AudiencesPage() {
  const [audience, setAudience] = useState<(ScrubInput & { drop?: string })[]>(seedAudience);
  const [scrub, setScrub] = useState<ScrubResult | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [dropFilter, setDropFilter] = useState<string>("all");
  const fileRef = useRef<HTMLInputElement>(null);

  const drops = useMemo(() => {
    const s = new Set(audience.map((a) => a.drop ?? "—"));
    return Array.from(s);
  }, [audience]);

  const visible = useMemo(() => {
    return audience.filter((c) => {
      const s = (c.status || "").toLowerCase();
      const isOptOut = s.includes("stop") || s.includes("opt");
      const isLit = ["sue", "attorney", "tcpa", "lawyer"].some((k) => s.includes(k));
      const isActive = !isOptOut && !isLit;
      if (filter === "active" && !isActive) return false;
      if (filter === "opt-out" && !isOptOut) return false;
      if (filter === "litigator" && !isLit) return false;
      if (dropFilter !== "all" && (c.drop ?? "—") !== dropFilter) return false;
      return true;
    });
  }, [audience, filter, dropFilter]);

  const counts = useMemo(() => {
    let active = 0, optOut = 0, lit = 0;
    audience.forEach((c) => {
      const s = (c.status || "").toLowerCase();
      if (["sue", "attorney", "tcpa", "lawyer"].some((k) => s.includes(k))) lit++;
      else if (s.includes("stop") || s.includes("opt")) optOut++;
      else active++;
    });
    return { active, optOut, lit };
  }, [audience]);

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result));
      const mapped = rows.map(mapCsvRow);
      const result = scrubAudience(mapped, SUPPRESSION);
      setScrub(result);
      // Append kept rows to audience list (assign latest drop id).
      const drop = `CCTX${Math.floor(Math.random() * 9000 + 1000)}`;
      setAudience((prev) => [...result.kept.map((r) => ({ ...r, drop })), ...prev]);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function exportFiltered() {
    const rows = visible.map((c) => ({
      phone: c.phone,
      first_name: c.firstName ?? "",
      last_name: c.lastName ?? "",
      city: c.city ?? "",
      address: c.address ?? "",
      status: c.status ?? "active",
      drop: c.drop ?? "",
    }));
    downloadCsv(`audience-${filter}-${Date.now()}.csv`, toCsv(rows));
  }

  function exportScrubReport() {
    if (!scrub) return;
    const rows = scrub.removed.map((r) => ({
      phone: r.phone,
      first_name: r.firstName ?? "",
      last_name: r.lastName ?? "",
      city: r.city ?? "",
      status: r.status ?? "",
      reason: r.reason,
    }));
    downloadCsv(`scrub-report-${Date.now()}.csv`, toCsv(rows));
  }

  function exportScrubbedList() {
    if (!scrub) return;
    const rows = scrub.kept.map((r) => ({
      phone: r.phone,
      first_name: r.firstName ?? "",
      last_name: r.lastName ?? "",
      city: r.city ?? "",
      address: r.address ?? "",
      status: "active",
    }));
    downloadCsv(`audience-clean-${Date.now()}.csv`, toCsv(rows));
  }

  return (
    <div>
      <PageHeader
        title="Audiences"
        subtitle="Upload, scrub, segment, and export. TCPA + carrier compliant."
        action={
          <div className="flex items-center gap-2">
            <button className="cta cta-secondary" onClick={exportFiltered}>
              <Download className="h-3.5 w-3.5" /> Export {filter === "all" ? "all" : filter}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleUpload}
            />
            <button className="cta cta-primary" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Upload CSV
            </button>
          </div>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Total contacts" icon={Users} value={audience.length.toLocaleString()} />
          <KpiCard label="Active" icon={ShieldCheck} value={counts.active.toLocaleString()} deltaTone="positive" />
          <KpiCard label="Opt-outs" icon={ShieldCheck} value={counts.optOut.toLocaleString()} hint="Suppressed" />
          <KpiCard label="Litigators" icon={ShieldCheck} value={counts.lit.toLocaleString()} deltaTone="negative" />
        </div>

        {scrub && (
          <Card className="mt-6 border-primary/30 bg-primary/5">
            <CardHeader
              title="Last scrub result"
              subtitle={`${scrub.stats.kept} kept · ${scrub.stats.optOut} opt-out · ${scrub.stats.litigator} litigators · ${scrub.stats.duplicate} duplicates · ${scrub.stats.invalid} invalid`}
              right={
                <div className="flex gap-2">
                  <button className="cta cta-secondary" onClick={exportScrubReport}>
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Removal report
                  </button>
                  <button className="cta cta-primary" onClick={exportScrubbedList}>
                    <Download className="h-3.5 w-3.5" /> Clean list
                  </button>
                </div>
              }
            />
            <div className="grid grid-cols-2 gap-3 px-5 py-4 md:grid-cols-5">
              {[
                ["Total uploaded", scrub.stats.total],
                ["Kept", scrub.stats.kept],
                ["Opt-out", scrub.stats.optOut],
                ["Litigators", scrub.stats.litigator],
                ["Duplicates", scrub.stats.duplicate],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border border-border bg-card px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value as number}</div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="mt-6">
          <CardHeader
            title="Audience list"
            subtitle="Filter by status or drop. Export the visible slice as CSV."
            right={
              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as StatusFilter)}
                  className="rounded-md border border-border bg-card px-2 py-1 text-xs"
                >
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="opt-out">Opt-out</option>
                  <option value="litigator">Litigator</option>
                </select>
                <select
                  value={dropFilter}
                  onChange={(e) => setDropFilter(e.target.value)}
                  className="rounded-md border border-border bg-card px-2 py-1 text-xs"
                >
                  <option value="all">All drops</option>
                  {drops.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Contact</th>
                  <th className="px-3 py-2.5 font-medium">Phone</th>
                  <th className="px-3 py-2.5 font-medium">City</th>
                  <th className="px-3 py-2.5 font-medium">Drop</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.slice(0, 50).map((c, i) => {
                  const s = (c.status || "").toLowerCase();
                  const isLit = ["sue", "attorney", "tcpa", "lawyer"].some((k) => s.includes(k));
                  const isOpt = s.includes("stop") || s.includes("opt");
                  return (
                    <tr key={`${c.phone}-${i}`} className="border-b border-border last:border-0 hover:bg-muted/40">
                      <td className="px-5 py-3 font-medium text-foreground">
                        {c.firstName} {c.lastName}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{c.phone}</td>
                      <td className="px-3 py-3 text-muted-foreground">{c.city || "—"}</td>
                      <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{c.drop ?? "—"}</td>
                      <td className="px-5 py-3">
                        {isLit ? (
                          <StatusPill tone="destructive">Litigator</StatusPill>
                        ) : isOpt ? (
                          <StatusPill tone="warning">Opt-out</StatusPill>
                        ) : (
                          <StatusPill tone="success">Active</StatusPill>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-muted-foreground">No contacts match the current filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {visible.length > 50 && (
            <div className="border-t border-border px-5 py-2 text-xs text-muted-foreground">
              Showing first 50 of {visible.length}. Export to see all.
            </div>
          )}
        </Card>

        <Card className="mt-6">
          <CardHeader title="CSV format" subtitle="Required header row" />
          <div className="px-5 py-4 text-xs text-muted-foreground">
            <code className="rounded bg-muted px-2 py-1 text-foreground">
              phone,first_name,last_name,city,address,status
            </code>
            <p className="mt-2">
              Status values like <span className="font-mono">stop</span>, <span className="font-mono">opt-out</span>, or
              text containing <span className="font-mono">attorney</span>/<span className="font-mono">tcpa</span> are
              automatically removed during scrubbing. Duplicate phone numbers are de-duped.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
