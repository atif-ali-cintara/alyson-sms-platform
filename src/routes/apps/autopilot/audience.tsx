import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SUPABASE_SQL_EDITOR } from "@/products/autopilot/lib/supabase-setup-hint";
import { getAudienceFn, deleteContactFn, type AudienceContactRow } from "@/products/autopilot/pipeline-server";
import { ChevronDown, Download, Users, Trash2, Loader2 } from "lucide-react";

export const Route = createFileRoute("/apps/autopilot/audience")({
  head: () => ({
    meta: [
      { title: "Audience library — SMS Auto-Pilot" },
      { name: "description", content: "Unified audience library keyed by phone with lifecycle, suppression, and validation status." },
    ],
  }),
  component: AudiencePage,
});

type LifecycleTone = "success" | "destructive" | "warning" | "primary" | "neutral";
type SuppressionTone = "neutral" | "warning";
type ValidationTone = "success" | "destructive" | "neutral";

function lifecycleTone(lc: string): LifecycleTone {
  if (lc === "converted_lead") return "success";
  if (lc === "unsubscribed" || lc === "invalid_phone") return "destructive";
  if (lc === "resting") return "warning";
  if (lc === "new" || lc === "eligible_again") return "primary";
  return "neutral";
}
function suppressionTone(s: string): SuppressionTone {
  return s === "none" ? "neutral" : "warning";
}
function validationTone(v: string): ValidationTone {
  if (v === "validated") return "success";
  if (v === "failed") return "destructive";
  return "neutral";
}

function AudiencePage() {
  const [rows, setRows] = useState<AudienceContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function loadRows() {
    setLoading(true);
    getAudienceFn()
      .then(setRows)
      .catch((e) => setFetchError(e instanceof Error ? e.message : "Failed to load audience"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadRows(); }, []);

  async function deleteContact(id: string) {
    if (!confirm("Delete this contact? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await deleteContactFn({ data: { id } });
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  const subtitle = loading
    ? "Loading audience…"
    : fetchError
      ? "Could not load audience — check Supabase credentials."
      : rows.length === 0
        ? "No audience saved yet. Connect Supabase to persist contacts, or run the campaign wizard and save when ready."
        : `${rows.length.toLocaleString()} contacts across all uploads.`;

  return (
    <>
      <PageHeader
        title="Audience library"
        subtitle={subtitle}
        action={<NotConnectedButton variant="cta-secondary" integration="CSV export"><Download />Export CSV</NotConnectedButton>}
      />

      <div className="px-6 flex items-center gap-2 pb-3">
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All lifecycles<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All suppression<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All states<ChevronDown /></NotConnectedButton>
        <NotConnectedButton variant="cta-dropdown" integration="Filtering">All uploads<ChevronDown /></NotConnectedButton>
      </div>

      <div className="px-6 pb-10">
        {/* Loading skeleton */}
        {loading && (
          <div className="rounded-xl border border-border bg-card p-8 flex items-center justify-center gap-3 text-muted-foreground text-sm">
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            Loading contacts from Supabase…
          </div>
        )}

        {/* Error state */}
        {!loading && fetchError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive space-y-2">
            <p><strong>Error:</strong> {fetchError}</p>
            {fetchError.includes("missing") && (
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
        {!loading && !fetchError && rows.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 flex flex-col items-center gap-3 text-center">
            <Users className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="text-sm font-semibold">No contacts yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Run a campaign — upload a CSV, complete the blacklist check, then click <strong>Save to Audience Library</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Data table */}
        {!loading && !fetchError && rows.length > 0 && (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                  <th className="text-left px-4 h-10 font-medium">Phone</th>
                  <th className="text-left px-4 font-medium">Name</th>
                  <th className="text-left px-4 font-medium">City</th>
                  <th className="text-left px-4 font-medium">State</th>
                  <th className="text-left px-4 font-medium">Campaign</th>
                  <th className="text-left px-4 font-medium">Upload</th>
                  <th className="text-left px-4 font-medium">Lifecycle</th>
                  <th className="text-left px-4 font-medium">Suppression</th>
                  <th className="text-left px-4 font-medium">Validation</th>
                  <th className="px-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-border hover:bg-muted/40 group">
                      <td className="px-4 h-12 font-mono text-xs">{r.phone}</td>
                      <td className="px-4">{[r.fname, r.lname].filter(Boolean).join(" ") || "—"}</td>
                      <td className="px-4">{r.city || "—"}</td>
                      <td className="px-4 tabular-nums">{r.state || "—"}</td>
                      <td className="px-4">{r.campaign || "—"}</td>
                      <td className="px-4 text-xs text-muted-foreground max-w-[140px] truncate" title={r.upload_name}>{r.upload_name || "—"}</td>
                      <td className="px-4">
                        <Badge tone={lifecycleTone(r.lifecycle)}>{r.lifecycle}</Badge>
                      </td>
                      <td className="px-4">
                        <Badge tone={suppressionTone(r.suppression)}>{r.suppression}</Badge>
                      </td>
                      <td className="px-4">
                        <Badge tone={validationTone(r.validation)}>{r.validation}</Badge>
                      </td>
                      <td className="px-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === r.id}
                          onClick={() => deleteContact(r.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 p-0 text-muted-foreground hover:text-red-600 hover:bg-red-50"
                        >
                          {deletingId === r.id
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <Trash2 className="h-3.5 w-3.5" />}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
