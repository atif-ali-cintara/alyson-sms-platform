import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiSettings } from "@/products/autopilot/lib/mock-data";
import { getIntegrationStatusFn } from "@/products/autopilot/pipeline-server";

export const Route = createFileRoute("/apps/autopilot/api-settings")({
  head: () => ({ meta: [{ title: "API settings — SMS Auto-Pilot" }, { name: "description", content: "Manage Blacklist Alliance, Validator, Creative, Klaviyo, and future Athena/Reply/Lead Sync APIs." }] }),
  component: ApiSettingsPage,
});

const inputCls = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm";

type IntegrationFlags = {
  blacklistAlliance: boolean;
  palisadePrepop: boolean;
  klaviyoSms: boolean;
};

function ApiSettingsPage() {
  const [flags, setFlags] = useState<IntegrationFlags | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getIntegrationStatusFn()
      .then((f) => {
        if (!cancelled) setFlags(f as IntegrationFlags);
      })
      .catch(() => {
        if (!cancelled) setFlags(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const connectedCount =
    flags != null ? Number(flags.blacklistAlliance) + Number(flags.palisadePrepop) : null;

  return (
    <>
      <PageHeader
        title="API settings"
        subtitle={
          connectedCount != null
            ? `${connectedCount} integration keys detected on server · Klaviyo SMS intentionally disabled · UI mirrors Cloudflare Worker env vars.`
            : `${apiSettings.length} integrations · loading server status…`
        }
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {apiSettings.map((a) => {
          const toneAndLabel = integrationBadge(a.name, flags);
          return (
            <div key={a.name} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-semibold">{a.name}</div>
                  <p className="text-xs text-muted-foreground mt-1">{integrationNote(a.name, a.note)}</p>
                </div>
                <Badge tone={toneAndLabel.tone}>{toneAndLabel.label}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Endpoint"><input className={inputCls} defaultValue={integrationEndpoint(a.name, a.endpoint)} disabled={a.status === "future"} readOnly /></Field>
                <Field label="Configure via env"><input className={inputCls} readOnly defaultValue={envHint(a.name)} /></Field>
                <Field label="Last synced"><input className={inputCls} defaultValue={flags ? "Checked on load" : "—"} disabled /></Field>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Button variant="cta-secondary" type="button" disabled={a.status === "future"}>
                  Keys live in Worker env (.dev.vars / dashboard)
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function integrationBadge(name: string, flags: IntegrationFlags | null): { tone: "success" | "warning" | "neutral" | "destructive"; label: string } {
  if (name === "Blacklist Alliance API") {
    if (!flags) return { tone: "neutral", label: "Checking…" };
    return flags.blacklistAlliance ? { tone: "success", label: "Live (key set)" } : { tone: "warning", label: "Needs BLACKLIST_ALLIANCE_API_KEY" };
  }
  if (name === "Validator API") {
    return {
      tone: "success",
      label: !flags ? "Checking…" : flags.palisadePrepop ? "Palisade + Bearer token set" : "Live (Palisade batch)",
    };
  }
  if (name === "Creative Generator API") return { tone: "neutral", label: "Not wired" };
  if (name === "Klaviyo API") return { tone: "destructive", label: "Paused — send stubbed" };
  return { tone: "neutral", label: "Future" };
}

function integrationNote(name: string, fallback: string): string {
  if (name === "Validator API") return "Palisade checkout prepop validate/batch — matches your n8n Prepop node.";
  if (name === "Klaviyo API") return "Your workflow keys stopped working — nothing in this app calls Klaviyo until you replace them.";
  return fallback;
}

function integrationEndpoint(name: string, fallback: string): string {
  if (name === "Validator API") return "https://api.palisade.ai/checkout/prepop/v2/validate/batch";
  return fallback;
}

function envHint(name: string): string {
  switch (name) {
    case "Blacklist Alliance API":
      return ".env.local BLACKLIST_ALLIANCE_API_KEY (= n8n ?key=)";
    case "Validator API":
      return "PALISADE_API_KEY (optional Bearer)";
    case "Klaviyo API":
      return "KLAVIYO_API_KEY (future)";
    default:
      return "—";
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-1.5">{label}</div>
      {children}
    </label>
  );
}
