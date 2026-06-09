import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileWarning, Search, Paperclip, ArrowRight, Download } from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { suspensionLogs, type SuspensionLog } from "@/products/capacity/lib/opsData";
import { cn } from "@/products/capacity/lib/utils";

export const Route = createFileRoute("/apps/capacity/suspensions")({
  head: () => ({ meta: [{ title: "Suspension Logs · Alyson" }] }),
  component: SuspensionsPage,
});

const statusTone = {
  open: "destructive",
  awaiting_us: "warning",
  awaiting_platform: "info",
  resolved: "success",
} as const;

function SuspensionsPage() {
  const [platform, setPlatform] = useState("all");
  const [issue, setIssue] = useState("all");
  const [q, setQ] = useState("");
  const [active, setActive] = useState<SuspensionLog | null>(suspensionLogs[0] ?? null);

  const platforms = Array.from(new Set(suspensionLogs.map((s) => s.platform)));
  const issues = Array.from(new Set(suspensionLogs.map((s) => s.issueType)));

  const filtered = useMemo(
    () =>
      suspensionLogs.filter(
        (s) =>
          (platform === "all" || s.platform === platform) &&
          (issue === "all" || s.issueType === issue) &&
          (q === "" || [s.id, s.brand, s.platform, s.summary, s.sourceDoc].join(" ").toLowerCase().includes(q.toLowerCase())),
      ),
    [platform, issue, q],
  );

  const open = suspensionLogs.filter((s) => s.status !== "resolved").length;
  const resolved = suspensionLogs.filter((s) => s.status === "resolved").length;
  const awaitingUs = suspensionLogs.filter((s) => s.status === "awaiting_us").length;

  return (
    <div>
      <PageHeader
        title="Suspension Logs"
        subtitle="Consolidated communication history with platforms — what they asked, what we provided, where we stand."
        action={
          <button className="cta cta-secondary">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Open cases" icon={FileWarning} value={String(open)} deltaTone={open ? "negative" : "positive"} />
          <KpiCard label="Awaiting our response" icon={FileWarning} value={String(awaitingUs)} />
          <KpiCard label="Resolved (90d)" icon={FileWarning} value={String(resolved)} deltaTone="positive" />
          <KpiCard label="Platforms involved" icon={FileWarning} value={String(platforms.length)} />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
          <Card>
            <CardHeader
              title="All cases"
              subtitle={`${filtered.length} log${filtered.length === 1 ? "" : "s"}`}
              right={
                <div className="flex items-center gap-1.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      placeholder="Search…"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      className="h-7 w-32 rounded-md border border-border bg-card pl-7 pr-2 text-xs"
                    />
                  </div>
                </div>
              }
            />
            <div className="flex flex-wrap gap-1.5 border-b border-border px-5 py-2.5">
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="h-7 rounded-md border border-border bg-card px-2 text-xs"
              >
                <option value="all">All platforms</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="h-7 rounded-md border border-border bg-card px-2 text-xs"
              >
                <option value="all">All issues</option>
                {issues.map((i) => (
                  <option key={i} value={i}>{i}</option>
                ))}
              </select>
            </div>
            <div className="divide-y divide-border">
              {filtered.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActive(s)}
                  className={cn(
                    "block w-full px-5 py-3 text-left transition hover:bg-muted/40",
                    active?.id === s.id && "bg-primary/5",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">
                        {s.platform} · {s.brand}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-muted-foreground">{s.issueType}</div>
                    </div>
                    <StatusPill tone={statusTone[s.status]}>{s.status.replace("_", " ")}</StatusPill>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{s.id}</span>
                    <span>·</span>
                    <span>Updated {s.updated}</span>
                  </div>
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="px-5 py-8 text-center text-sm text-muted-foreground">No matching cases.</div>
              )}
            </div>
          </Card>

          {active && <CaseDetail log={active} />}
        </div>
      </div>
    </div>
  );
}

function CaseDetail({ log }: { log: SuspensionLog }) {
  return (
    <Card>
      <CardHeader
        title={`${log.platform} · ${log.brand}`}
        subtitle={`${log.id} · ${log.issueType}`}
        right={<StatusPill tone={statusTone[log.status]}>{log.status.replace("_", " ")}</StatusPill>}
      />
      <div className="space-y-5 px-5 py-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Summary</div>
          <p className="mt-1 text-sm text-foreground">{log.summary}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Platform requested</div>
            <ul className="mt-1.5 space-y-1 text-sm">
              {log.requested.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-foreground">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">We provided</div>
            <ul className="mt-1.5 space-y-1 text-sm">
              {log.provided.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-foreground">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Communication history</div>
          <ol className="mt-2 space-y-3">
            {log.events.map((e, i) => (
              <li key={i} className="relative pl-6">
                <span
                  className={cn(
                    "absolute left-0 top-1 h-3 w-3 rounded-full ring-4 ring-card",
                    e.actor === "platform" ? "bg-warning" : "bg-primary",
                  )}
                />
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {e.actor === "platform" ? log.platform : "Alyson Ops"}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                  <span>{e.date}</span>
                </div>
                <div className="mt-0.5 text-sm font-medium text-foreground">{e.title}</div>
                <div className="mt-0.5 text-sm text-muted-foreground">{e.body}</div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Paperclip className="h-3 w-3" />
            {log.sourceDoc}
          </a>
          <div className="text-[11px] text-muted-foreground">Opened {log.opened}</div>
        </div>
      </div>
    </Card>
  );
}
