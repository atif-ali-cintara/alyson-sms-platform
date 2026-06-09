import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileSignature, CheckCircle2, Clock, XCircle, Search, Download } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { agreements, type Agreement, type AgreementStatus } from "@/products/capacity/lib/opsData";
import { cn } from "@/products/capacity/lib/utils";

export const Route = createFileRoute("/apps/capacity/agreements")({
  head: () => ({ meta: [{ title: "Carrier Agreements · Alyson" }] }),
  component: AgreementsPage,
});

const statusTone: Record<AgreementStatus, "success" | "warning" | "destructive" | "neutral" | "info"> = {
  active: "success",
  pending: "warning",
  rejected: "destructive",
  expired: "neutral",
  draft: "info",
};

function AgreementsPage() {
  const [type, setType] = useState<"all" | "10DLC" | "TFN">("all");
  const [platform, setPlatform] = useState<string>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const platforms = Array.from(new Set(agreements.map((a) => a.platform)));

  const filtered = useMemo(() => {
    return agreements.filter(
      (a) =>
        (type === "all" || a.type === type) &&
        (platform === "all" || a.platform === platform) &&
        (q === "" ||
          [a.id, a.brand, a.platform, a.useCase, a.campaignId].join(" ").toLowerCase().includes(q.toLowerCase())),
    );
  }, [type, platform, q]);

  const counts = {
    active: agreements.filter((a) => a.status === "active").length,
    pending: agreements.filter((a) => a.status === "pending").length,
    rejected: agreements.filter((a) => a.status === "rejected").length,
    attention: agreements.filter((a) => a.status === "pending" || a.status === "rejected" || a.status === "expired").length,
  };

  return (
    <div>
      <PageHeader
        title="Campaign-Carrier Agreements"
        subtitle="Track 10DLC and Toll-Free Number applications, approvals, and renewals per platform."
        action={
          <button className="cta cta-secondary">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Active" icon={CheckCircle2} value={String(counts.active)} deltaTone="positive" />
          <KpiCard label="Pending" icon={Clock} value={String(counts.pending)} />
          <KpiCard label="Rejected" icon={XCircle} value={String(counts.rejected)} deltaTone={counts.rejected ? "negative" : undefined} />
          <KpiCard label="Need attention" icon={FileSignature} value={String(counts.attention)} />
        </div>

        <Card className="mt-6">
          <CardHeader
            title="Registrations"
            subtitle={`${filtered.length} of ${agreements.length} agreements`}
            right={
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    placeholder="Search…"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="h-7 w-44 rounded-md border border-border bg-card pl-7 pr-2 text-xs"
                  />
                </div>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as "all" | "10DLC" | "TFN")}
                  className="h-7 rounded-md border border-border bg-card px-2 text-xs"
                >
                  <option value="all">All types</option>
                  <option value="10DLC">10DLC</option>
                  <option value="TFN">TFN</option>
                </select>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="h-7 rounded-md border border-border bg-card px-2 text-xs"
                >
                  <option value="all">All platforms</option>
                  {platforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">ID</th>
                  <th className="px-3 py-2.5 font-medium">Platform</th>
                  <th className="px-3 py-2.5 font-medium">Brand</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                  <th className="px-3 py-2.5 font-medium">Use case</th>
                  <th className="px-3 py-2.5 font-medium">Updated</th>
                  <th className="px-5 py-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const isOpen = open === a.id;
                  const needsAttn = a.status === "pending" || a.status === "rejected" || a.status === "expired";
                  return (
                    <FragmentRow
                      key={a.id}
                      a={a}
                      isOpen={isOpen}
                      needsAttn={needsAttn}
                      onToggle={() => setOpen(isOpen ? null : a.id)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function FragmentRow({
  a,
  isOpen,
  needsAttn,
  onToggle,
}: {
  a: Agreement;
  isOpen: boolean;
  needsAttn: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={cn(
          "cursor-pointer border-b border-border last:border-0 hover:bg-muted/40",
          needsAttn && "bg-warning/[0.04]",
        )}
      >
        <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{a.id}</td>
        <td className="px-3 py-3 font-medium text-foreground">{a.platform}</td>
        <td className="px-3 py-3 text-muted-foreground">{a.brand}</td>
        <td className="px-3 py-3">
          <StatusPill tone={a.type === "10DLC" ? "info" : "neutral"}>{a.type}</StatusPill>
        </td>
        <td className="px-3 py-3 text-muted-foreground">{a.useCase}</td>
        <td className="px-3 py-3 text-xs text-muted-foreground">{a.updated}</td>
        <td className="px-5 py-3 text-right">
          <StatusPill
            tone={
              a.status === "active"
                ? "success"
                : a.status === "pending"
                  ? "warning"
                  : a.status === "rejected"
                    ? "destructive"
                    : "neutral"
            }
          >
            {a.status}
          </StatusPill>
        </td>
      </tr>
      {isOpen && (
        <tr className="bg-muted/30">
          <td colSpan={7} className="px-5 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Campaign</div>
                <div className="mt-1 text-sm">{a.campaignId ?? "—"}</div>
                <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Throughput</div>
                <div className="mt-1 text-sm">{a.throughput}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Submitted</div>
                <div className="mt-1 text-sm">{a.submitted}</div>
                <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Notes</div>
                <div className="mt-1 text-sm text-muted-foreground">{a.notes}</div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
