import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageHeader } from "@/products/autopilot/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { NotConnectedButton } from "@/products/autopilot/components/not-connected";
import { campaigns, statusTone } from "@/products/autopilot/lib/mock-data";
import { fmtMoney, fmtNum, fmtPct } from "@/products/autopilot/lib/format";
import { Download, ArrowLeft, Calendar, CheckCircle2, Send } from "lucide-react";
import { cn } from "@/products/autopilot/lib/utils";

export const Route = createFileRoute("/apps/autopilot/campaigns/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.id} — Campaign · SMS Auto-Pilot` },
      { name: "description", content: "Campaign detail with cleaning, enrichment, creative, KPIs, and sequence progress." },
    ],
  }),
  component: CampaignDetail,
  notFoundComponent: () => <div className="p-6">Campaign not found.</div>,
  loader: ({ params }) => {
    const c = campaigns.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return c;
  },
});

function CampaignDetail() {
  const c = Route.useLoaderData() as (typeof campaigns)[number];
  const deliveryRate = c.delivered ? (c.delivered / c.sends) * 100 : 0;
  const ctr = c.delivered ? (c.klaviyoClicks / c.delivered) * 100 : 0;
  const leadRate = c.delivered ? (c.leads / c.delivered) * 100 : 0;
  const roas = c.cost ? c.revenue / c.cost : 0;
  return (
    <>
      <PageHeader
        title={c.name}
        subtitle={`Drop ${c.dropId} · Send ${c.sendNumber} of 4 · ${c.platform} · ${fmtNum(c.totalSendable)} sendable contacts`}
        action={
          <>
            <Link to="/apps/autopilot/campaigns" className={cn(buttonVariants({ variant: "cta-secondary" }), "inline-flex no-underline")}><ArrowLeft />Back</Link>
            <NotConnectedButton variant="cta-secondary" integration="CSV export"><Download />Final CSV</NotConnectedButton>
          </>
        }
        meta={<div className="flex items-center gap-2"><Badge tone={statusTone(c.status)}>{c.status}</Badge><Badge tone="neutral">{c.platform}</Badge><Badge tone="outline">{c.medium}</Badge></div>}
      />
      <div className="px-6 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 pb-10">
        <div className="space-y-3">
          <Section title="Audience funnel">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Uploaded" value={fmtNum(c.totalUploaded)} />
              <Stat label="Valid" value={fmtNum(c.totalValid)} />
              <Stat label="Suppressed" value={fmtNum(c.totalSuppressed)} />
              <Stat label="Sendable" value={fmtNum(c.totalSendable)} />
            </div>
          </Section>
          <Section title="KPIs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Sends" value={fmtNum(c.sends)} />
              <Stat label="Delivered" value={fmtNum(c.delivered)} />
              <Stat label="Delivery rate" value={fmtPct(deliveryRate)} />
              <Stat label="Bounces" value={fmtNum(c.bounces)} />
              <Stat label="Klaviyo CTR" value={fmtPct(ctr)} />
              <Stat label="Leads" value={fmtNum(c.leads)} />
              <Stat label="Lead rate" value={fmtPct(leadRate)} />
              <Stat label="ROAS" value={`${roas.toFixed(1)}×`} />
              <Stat label="Revenue" value={fmtMoney(c.revenue)} />
              <Stat label="Cost" value={fmtMoney(c.cost)} />
              <Stat label="CPL" value={c.leads ? fmtMoney(c.cost / c.leads) : "—"} />
              <Stat label="Unsubs" value={fmtNum(c.unsubscribes)} />
            </div>
          </Section>
          <Section title="Creative">
            <div className="rounded-md border border-border p-3 bg-muted/40">
              <div className="text-xs text-muted-foreground">Variant A</div>
              <div className="text-sm mt-1">Hi {"{{fname}}"} — your free {c.offer.toLowerCase()} estimate is ready. Tap to confirm: {"{{actual_link_with_prepop}}"}. Reply STOP to opt out.</div>
            </div>
            <div className="rounded-md border border-border p-3 bg-muted/40 mt-2">
              <div className="text-xs text-muted-foreground">Variant B</div>
              <div className="text-sm mt-1">{"{{fname}}"}, quick check — finish your {c.offer.toLowerCase()} request here: {"{{actual_link_with_prepop}}"}. Reply STOP to opt out.</div>
            </div>
          </Section>
          <Section title="Activity timeline">
            <ul className="space-y-2 text-sm">
              <Tl icon={Send} text={`Created ${c.createdAt}`} />
              <Tl icon={CheckCircle2} text="CSV uploaded · 5,230 rows · 18 invalid phones flagged" />
              <Tl icon={CheckCircle2} text="Suppression scan complete · 210 numbers excluded" />
              <Tl icon={CheckCircle2} text="Validator API · 4,978 enriched · 2 skipped" />
              <Tl icon={Calendar} text={`Scheduled via Klaviyo for ${c.scheduledAt}`} />
            </ul>
          </Section>
        </div>
        <aside className="space-y-3">
          <Section title="Routing">
            <Row k="Source" v={c.source} />
            <Row k="Campaign" v={c.campaign} />
            <Row k="Medium" v={c.medium} />
            <Row k="Offer" v={c.offer} />
            <Row k="Sequence" v={<Link to="/apps/autopilot/sequences/$id" params={{ id: c.sequenceId }} className="text-primary hover:underline">{c.sequenceId}</Link>} />
            <Row k="Created" v={c.createdAt} />
            <Row k="Scheduled" v={c.scheduledAt} />
            <Row k="Window" v="9:00 AM – 5:00 PM local" />
          </Section>
          <Section title="Sequence progress">
            <div className="space-y-2 text-sm">
              {[1,2,3,4].map((n) => (
                <div key={n} className="flex items-center justify-between">
                  <span>Send {n}</span>
                  <Badge tone={n < c.sendNumber ? "success" : n === c.sendNumber ? "primary" : "neutral"}>
                    {n < c.sendNumber ? "Done" : n === c.sendNumber ? "Current" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          </Section>
        </aside>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="px-5 py-3 border-b border-border"><h2 className="text-sm font-semibold">{title}</h2></div>
      <div className="p-5">{children}</div>
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border p-3 bg-muted/30">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold tabular-nums mt-1">{value}</div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm py-1.5 border-b border-border last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-foreground">{v}</span>
    </div>
  );
}
function Tl({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <li className="flex items-start gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground mt-0.5" />
      <span>{text}</span>
    </li>
  );
}
