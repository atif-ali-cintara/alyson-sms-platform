import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { Badge } from "@/components/ui/badge";
import { platforms } from "@/products/autopilot/lib/mock-data";

export const Route = createFileRoute("/apps/autopilot/platforms")({
  head: () => ({ meta: [{ title: "Platform settings — SMS Auto-Pilot" }, { name: "description", content: "Connect Klaviyo and reserve placeholders for Sinch and future SMS platforms." }] }),
  component: PlatformsPage,
});

const inputCls = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm";

function PlatformsPage() {
  return (
    <>
      <PageHeader
        title="Platform settings"
        subtitle="Klaviyo is the V1 target platform. Sinch and future providers are reserved for multi-platform routing. None are connected yet."
      />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {platforms.map((p) => (
          <div key={p.name} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className="text-base font-semibold">{p.name}</div>
              <div className="flex items-center gap-2">
                {p.isDefault && <Badge tone="primary">Default</Badge>}
                <Badge tone="warning">Not connected yet</Badge>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="API key"><input className={inputCls} defaultValue={p.apiKey} placeholder="pk_•••••" /></Field>
              <Field label="Sender / profile ID"><input className={inputCls} defaultValue={p.senderId} /></Field>
              <Field label="List ID"><input className={inputCls} defaultValue={p.listId} /></Field>
              <Field label="Last successful connection"><input className={inputCls} defaultValue="—" disabled /></Field>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <NotConnectedButton variant="cta-secondary" integration={p.name}>Test connection</NotConnectedButton>
              <NotConnectedButton variant="cta-secondary" integration={p.name}>Save</NotConnectedButton>
              {!p.isDefault && <NotConnectedButton variant="cta-secondary" integration={p.name}>Set as default</NotConnectedButton>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-1.5">{label}</div>
      {children}
    </label>
  );
}
