import { createFileRoute } from "@tanstack/react-router";
import React, { useMemo, useState } from "react";
import {
  Building2,
  Megaphone,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Download,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import {
  brands as seedBrands,
  campaigns10DLC as seedCampaigns,
  brandStatusTone,
  campaignStatusTone,
  type Brand,
  type Campaign10DLC,
} from "@/products/capacity/lib/registryData";
import { cn } from "@/products/capacity/lib/utils";

export const Route = createFileRoute("/apps/capacity/registry")({
  head: () => ({ meta: [{ title: "Direct 10DLC Registry · Alyson" }] }),
  component: RegistryPage,
});

type Tab = "overview" | "brands" | "campaigns" | "new-brand" | "new-campaign";

function RegistryPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [brands, setBrands] = useState<Brand[]>(seedBrands);
  const [campaigns, setCampaigns] = useState<Campaign10DLC[]>(seedCampaigns);
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      brandsVetted: brands.filter((b) => b.status === "vetted" || b.status === "verified").length,
      brandsPending: brands.filter((b) => b.status === "submitted" || b.status === "draft").length,
      campaignsApproved: campaigns.filter((c) => c.status === "approved").length,
      campaignsPending: campaigns.filter((c) => c.status === "pending" || c.status === "submitted").length,
      actionRequired: campaigns.filter((c) => c.status === "rejected" || c.status === "expired").length,
    }),
    [brands, campaigns],
  );

  function exportCsv() {
    const rows: string[] = [
      "type,id,brand,name_or_legal,status,submitted,updated",
      ...brands.map((b) => `brand,${b.id},${b.legalName},${b.dbaName ?? ""},${b.status},${b.submitted},${b.updated}`),
      ...campaigns.map((c) => {
        const b = brands.find((x) => x.id === c.brandId);
        return `campaign,${c.id},${b?.legalName ?? ""},${c.name},${c.status},${c.submitted},${c.updated}`;
      }),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `10dlc-registry-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Direct 10DLC Registry"
        subtitle="Register brands and campaigns directly with The Campaign Registry — no SMS platform required."
        action={
          <div className="flex items-center gap-2">
            <button className="cta cta-secondary" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button className="cta cta-primary" onClick={() => setTab("new-campaign")}>
              <Plus className="h-3.5 w-3.5" /> New campaign
            </button>
          </div>
        }
      />

      <div className="px-6 pb-10">
        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-4 py-2.5 text-sm text-success">
            <ShieldCheck className="h-4 w-4" />
            {notice}
            <button className="ml-auto text-xs text-muted-foreground hover:text-foreground" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1 border-b border-border">
          {(
            [
              ["overview", "Overview"],
              ["brands", `Brands (${brands.length})`],
              ["campaigns", `Campaigns (${campaigns.length})`],
              ["new-brand", "+ Register brand"],
              ["new-campaign", "+ Register campaign"],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "border-b-2 px-3 py-2 text-sm",
                tab === id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <Overview
            counts={counts}
            brands={brands}
            campaigns={campaigns}
            onJump={(t) => setTab(t)}
          />
        )}
        {tab === "brands" && <BrandsTable brands={brands} />}
        {tab === "campaigns" && <CampaignsTable brands={brands} campaigns={campaigns} />}
        {tab === "new-brand" && (
          <NewBrandForm
            onSubmit={(b) => {
              setBrands((prev) => [b, ...prev]);
              setNotice(`Brand "${b.legalName}" submitted to The Campaign Registry.`);
              setTab("brands");
            }}
          />
        )}
        {tab === "new-campaign" && (
          <NewCampaignForm
            brands={brands}
            onSubmit={(c) => {
              setCampaigns((prev) => [c, ...prev]);
              setNotice(`Campaign "${c.name}" submitted. Awaiting MNO review.`);
              setTab("campaigns");
            }}
          />
        )}
      </div>
    </div>
  );
}

function Overview({
  counts,
  brands,
  campaigns,
  onJump,
}: {
  counts: { brandsVetted: number; brandsPending: number; campaignsApproved: number; campaignsPending: number; actionRequired: number };
  brands: Brand[];
  campaigns: Campaign10DLC[];
  onJump: (t: Tab) => void;
}) {
  return (
    <div>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="Vetted brands" icon={CheckCircle2} value={String(counts.brandsVetted)} deltaTone="positive" />
        <KpiCard label="Brands in review" icon={Clock} value={String(counts.brandsPending)} />
        <KpiCard label="Approved campaigns" icon={Megaphone} value={String(counts.campaignsApproved)} deltaTone="positive" />
        <KpiCard
          label="Action required"
          icon={XCircle}
          value={String(counts.actionRequired)}
          deltaTone={counts.actionRequired ? "negative" : undefined}
        />
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent brands" right={<button className="cta cta-secondary" onClick={() => onJump("brands")}>View all</button>} />
          <ul className="divide-y divide-border">
            {brands.slice(0, 4).map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{b.legalName}</div>
                  <div className="truncate text-xs text-muted-foreground">{b.entityType} · {b.vertical} · EIN {b.ein}</div>
                </div>
                <StatusPill tone={brandStatusTone(b.status)}>{b.status}</StatusPill>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Recent campaigns" right={<button className="cta cta-secondary" onClick={() => onJump("campaigns")}>View all</button>} />
          <ul className="divide-y divide-border">
            {campaigns.slice(0, 4).map((c) => {
              const b = brands.find((x) => x.id === c.brandId);
              return (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <Megaphone className="h-4 w-4 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{b?.legalName} · {c.useCase}</div>
                  </div>
                  <StatusPill tone={campaignStatusTone(c.status)}>{c.status}</StatusPill>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function BrandsTable({ brands }: { brands: Brand[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const filtered = brands.filter(
    (b) =>
      (status === "all" || b.status === status) &&
      (q === "" || [b.id, b.legalName, b.dbaName, b.ein, b.vertical].join(" ").toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <Card className="mt-5">
      <CardHeader
        title="Registered brands"
        subtitle={`${filtered.length} of ${brands.length}`}
        right={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search…"
                className="h-7 w-44 rounded-md border border-border bg-card pl-7 pr-2 text-xs"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-7 rounded-md border border-border bg-card px-2 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="verified">Verified</option>
              <option value="vetted">Vetted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-2.5 font-medium">Brand ID</th>
              <th className="px-3 py-2.5 font-medium">Legal name</th>
              <th className="px-3 py-2.5 font-medium">EIN</th>
              <th className="px-3 py-2.5 font-medium">Entity</th>
              <th className="px-3 py-2.5 font-medium">Vertical</th>
              <th className="px-3 py-2.5 font-medium">Trust</th>
              <th className="px-5 py-2.5 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{b.id}</td>
                <td className="px-3 py-3 font-medium text-foreground">
                  {b.legalName}
                  {b.dbaName && <span className="ml-1 text-xs text-muted-foreground">· dba {b.dbaName}</span>}
                </td>
                <td className="px-3 py-3 font-mono text-xs">{b.ein}</td>
                <td className="px-3 py-3 text-muted-foreground">{b.entityType}</td>
                <td className="px-3 py-3 text-muted-foreground">{b.vertical}</td>
                <td className="px-3 py-3 tabular-nums">{b.trustScore ?? "—"}</td>
                <td className="px-5 py-3 text-right">
                  <StatusPill tone={brandStatusTone(b.status)}>{b.status}</StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function CampaignsTable({ brands, campaigns }: { brands: Brand[]; campaigns: Campaign10DLC[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [open, setOpen] = useState<string | null>(null);
  const filtered = campaigns.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (q === "" || [c.id, c.name, c.useCase].join(" ").toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <Card className="mt-5">
      <CardHeader
        title="Registered campaigns"
        subtitle={`${filtered.length} of ${campaigns.length}`}
        right={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search…"
                className="h-7 w-44 rounded-md border border-border bg-card pl-7 pr-2 text-xs"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-7 rounded-md border border-border bg-card px-2 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="pending">Pending MNO</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-2.5 font-medium">Campaign ID</th>
              <th className="px-3 py-2.5 font-medium">Name</th>
              <th className="px-3 py-2.5 font-medium">Brand</th>
              <th className="px-3 py-2.5 font-medium">Use case</th>
              <th className="px-3 py-2.5 font-medium">Updated</th>
              <th className="px-5 py-2.5 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => {
              const b = brands.find((x) => x.id === c.brandId);
              const isOpen = open === c.id;
              return (
                <React.Fragment key={c.id}>
                  <tr
                    onClick={() => setOpen(isOpen ? null : c.id)}
                    className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/40"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{c.tCampaignId ?? c.id}</td>
                    <td className="px-3 py-3 font-medium text-foreground">{c.name}</td>
                    <td className="px-3 py-3 text-muted-foreground">{b?.legalName ?? "—"}</td>
                    <td className="px-3 py-3 text-muted-foreground">{c.useCase}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{c.updated}</td>
                    <td className="px-5 py-3 text-right">
                      <StatusPill tone={campaignStatusTone(c.status)}>{c.status}</StatusPill>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-muted/30">
                      <td colSpan={6} className="px-5 py-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <Label>Description</Label>
                            <Body>{c.description}</Body>
                            <Label className="mt-3">Message flow / opt-in</Label>
                            <Body>{c.messageFlow}</Body>
                            <Label className="mt-3">Sample messages</Label>
                            <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-foreground">
                              {c.sampleMessages.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <Label>Keywords</Label>
                            <Body>OPT-IN: {c.optInKeywords}</Body>
                            <Body>OPT-OUT: {c.optOutKeywords}</Body>
                            <Body>HELP: {c.helpKeywords}</Body>
                            <Label className="mt-3">Attributes</Label>
                            <Body>
                              Embedded link: {c.hasEmbeddedLink ? "Yes" : "No"} · Embedded phone: {c.hasEmbeddedPhone ? "Yes" : "No"} ·
                              Affiliate: {c.affiliateMarketing ? "Yes" : "No"} · Age-gated: {c.ageGated ? "Yes" : "No"} ·
                              Direct lending: {c.directLending ? "Yes" : "No"}
                            </Body>
                            <Label className="mt-3">Carrier (MNO) approvals</Label>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {c.mnoApprovals.length === 0 ? (
                                <span className="text-xs text-muted-foreground">Not yet submitted to carriers.</span>
                              ) : (
                                c.mnoApprovals.map((m) => (
                                  <span
                                    key={m.carrier}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs"
                                  >
                                    <span className="font-medium">{m.carrier}</span>
                                    <StatusPill
                                      tone={
                                        m.status === "approved"
                                          ? "success"
                                          : m.status === "pending"
                                            ? "warning"
                                            : "destructive"
                                      }
                                    >
                                      {m.status}
                                    </StatusPill>
                                    {m.tpm && <span className="text-muted-foreground">{m.tpm} TPM</span>}
                                  </span>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", className)}>
      {children}
    </div>
  );
}
function Body({ children }: { children: React.ReactNode }) {
  return <div className="mt-1 text-sm text-foreground">{children}</div>;
}

function Field({
  label,
  children,
  hint,
  full,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  full?: boolean;
}) {
  return (
    <label className={cn("flex flex-col gap-1", full && "md:col-span-2")}>
      <span className="text-xs font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function NewBrandForm({ onSubmit }: { onSubmit: (b: Brand) => void }) {
  const [f, setF] = useState({
    legalName: "",
    dbaName: "",
    ein: "",
    entityType: "Private Profit" as Brand["entityType"],
    vertical: "",
    website: "",
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
    email: "",
    phone: "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const required = f.legalName && f.ein && f.vertical && f.website && f.street && f.city && f.state && f.postalCode && f.email && f.phone;

  return (
    <form
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!required) return;
        const today = new Date().toISOString().slice(0, 10);
        onSubmit({
          id: `BR-${Math.floor(1000 + Math.random() * 9000)}`,
          ...f,
          status: "submitted",
          submitted: today,
          updated: today,
        });
      }}
    >
      <Card>
        <CardHeader title="Register a brand directly with TCR" subtitle="All fields required by The Campaign Registry." />
        <div className="grid gap-4 px-5 py-5 md:grid-cols-2">
          <Field label="Legal company name *">
            <input className="form-input" value={f.legalName} onChange={(e) => set("legalName", e.target.value)} required />
          </Field>
          <Field label="DBA / brand name">
            <input className="form-input" value={f.dbaName} onChange={(e) => set("dbaName", e.target.value)} />
          </Field>
          <Field label="EIN (Tax ID) *" hint="9-digit US Employer Identification Number">
            <input className="form-input" value={f.ein} onChange={(e) => set("ein", e.target.value)} required />
          </Field>
          <Field label="Entity type *">
            <select
              className="form-input"
              value={f.entityType}
              onChange={(e) => set("entityType", e.target.value as Brand["entityType"])}
            >
              <option>Private Profit</option>
              <option>Public Profit</option>
              <option>Non-Profit</option>
              <option>Government</option>
              <option>Sole Proprietor</option>
            </select>
          </Field>
          <Field label="Vertical / industry *">
            <input className="form-input" value={f.vertical} onChange={(e) => set("vertical", e.target.value)} required />
          </Field>
          <Field label="Website URL *">
            <input className="form-input" type="url" value={f.website} onChange={(e) => set("website", e.target.value)} required />
          </Field>
          <Field label="Street *" full>
            <input className="form-input" value={f.street} onChange={(e) => set("street", e.target.value)} required />
          </Field>
          <Field label="City *">
            <input className="form-input" value={f.city} onChange={(e) => set("city", e.target.value)} required />
          </Field>
          <Field label="State / region *">
            <input className="form-input" value={f.state} onChange={(e) => set("state", e.target.value)} required />
          </Field>
          <Field label="Postal code *">
            <input className="form-input" value={f.postalCode} onChange={(e) => set("postalCode", e.target.value)} required />
          </Field>
          <Field label="Country *">
            <input className="form-input" value={f.country} onChange={(e) => set("country", e.target.value)} required />
          </Field>
          <Field label="Support email *">
            <input className="form-input" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} required />
          </Field>
          <Field label="Support phone *">
            <input className="form-input" value={f.phone} onChange={(e) => set("phone", e.target.value)} required />
          </Field>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="submit"
            disabled={!required}
            className="cta cta-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Submit to TCR
          </button>
        </div>
      </Card>
    </form>
  );
}

function NewCampaignForm({
  brands,
  onSubmit,
}: {
  brands: Brand[];
  onSubmit: (c: Campaign10DLC) => void;
}) {
  const verified = brands.filter((b) => b.status === "verified" || b.status === "vetted");
  const [f, setF] = useState({
    brandId: verified[0]?.id ?? brands[0]?.id ?? "",
    name: "",
    useCase: "Marketing" as Campaign10DLC["useCase"],
    description: "",
    messageFlow: "",
    sampleMessages: "",
    optInKeywords: "START, YES",
    optInMessage: "",
    optOutKeywords: "STOP, END, QUIT, UNSUBSCRIBE, CANCEL",
    optOutMessage: "",
    helpKeywords: "HELP, INFO",
    helpMessage: "",
    hasEmbeddedLink: false,
    hasEmbeddedPhone: false,
    affiliateMarketing: false,
    ageGated: false,
    directLending: false,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const required =
    f.brandId && f.name && f.description && f.messageFlow && f.sampleMessages && f.optInMessage && f.optOutMessage && f.helpMessage;

  return (
    <form
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!required) return;
        const today = new Date().toISOString().slice(0, 10);
        onSubmit({
          id: `C-${Math.floor(1000 + Math.random() * 9000)}`,
          brandId: f.brandId,
          name: f.name,
          useCase: f.useCase,
          subUseCases: [f.useCase],
          description: f.description,
          messageFlow: f.messageFlow,
          sampleMessages: f.sampleMessages
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          hasEmbeddedLink: f.hasEmbeddedLink,
          hasEmbeddedPhone: f.hasEmbeddedPhone,
          affiliateMarketing: f.affiliateMarketing,
          ageGated: f.ageGated,
          directLending: f.directLending,
          optInKeywords: f.optInKeywords,
          optInMessage: f.optInMessage,
          optOutKeywords: f.optOutKeywords,
          optOutMessage: f.optOutMessage,
          helpKeywords: f.helpKeywords,
          helpMessage: f.helpMessage,
          status: "submitted",
          submitted: today,
          updated: today,
          mnoApprovals: [
            { carrier: "T-Mobile", status: "pending" },
            { carrier: "AT&T", status: "pending" },
            { carrier: "Verizon", status: "pending" },
            { carrier: "US Cellular", status: "pending" },
          ],
        });
      }}
    >
      <Card>
        <CardHeader title="Register a 10DLC campaign directly" subtitle="Submitted straight to TCR — bypasses any SMS platform." />
        <div className="grid gap-4 px-5 py-5 md:grid-cols-2">
          <Field label="Brand *" hint="Brand must be verified before campaign approval">
            <select className="form-input" value={f.brandId} onChange={(e) => set("brandId", e.target.value)} required>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.legalName} ({b.status})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Campaign name *">
            <input className="form-input" value={f.name} onChange={(e) => set("name", e.target.value)} required />
          </Field>
          <Field label="Use case *">
            <select
              className="form-input"
              value={f.useCase}
              onChange={(e) => set("useCase", e.target.value as Campaign10DLC["useCase"])}
            >
              <option>Marketing</option>
              <option>Mixed</option>
              <option>Account Notification</option>
              <option>Customer Care</option>
              <option>Delivery Notification</option>
              <option>Higher Education</option>
              <option>Polling & Voting</option>
              <option>Public Service Announcement</option>
            </select>
          </Field>
          <Field label="Campaign description *" full>
            <textarea
              className="form-input min-h-[70px]"
              value={f.description}
              onChange={(e) => set("description", e.target.value)}
              required
            />
          </Field>
          <Field label="Message flow / opt-in process *" full hint="Describe exactly how consumers opt in to receive messages.">
            <textarea
              className="form-input min-h-[70px]"
              value={f.messageFlow}
              onChange={(e) => set("messageFlow", e.target.value)}
              required
            />
          </Field>
          <Field label="Sample messages * (one per line)" full>
            <textarea
              className="form-input min-h-[80px]"
              value={f.sampleMessages}
              onChange={(e) => set("sampleMessages", e.target.value)}
              required
            />
          </Field>

          <Field label="Opt-in keywords">
            <input className="form-input" value={f.optInKeywords} onChange={(e) => set("optInKeywords", e.target.value)} />
          </Field>
          <Field label="Opt-in confirmation message *">
            <input className="form-input" value={f.optInMessage} onChange={(e) => set("optInMessage", e.target.value)} required />
          </Field>
          <Field label="Opt-out keywords">
            <input className="form-input" value={f.optOutKeywords} onChange={(e) => set("optOutKeywords", e.target.value)} />
          </Field>
          <Field label="Opt-out confirmation message *">
            <input className="form-input" value={f.optOutMessage} onChange={(e) => set("optOutMessage", e.target.value)} required />
          </Field>
          <Field label="HELP keywords">
            <input className="form-input" value={f.helpKeywords} onChange={(e) => set("helpKeywords", e.target.value)} />
          </Field>
          <Field label="HELP response message *">
            <input className="form-input" value={f.helpMessage} onChange={(e) => set("helpMessage", e.target.value)} required />
          </Field>

          <div className="md:col-span-2">
            <Label>Campaign attributes</Label>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-5">
              {([
                ["hasEmbeddedLink", "Embedded link"],
                ["hasEmbeddedPhone", "Embedded phone"],
                ["affiliateMarketing", "Affiliate marketing"],
                ["ageGated", "Age-gated"],
                ["directLending", "Direct lending"],
              ] as [keyof typeof f, string][]).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(f[k])}
                    onChange={(e) => set(k, e.target.checked as never)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="submit"
            disabled={!required}
            className="cta cta-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Submit to TCR
          </button>
        </div>
      </Card>
    </form>
  );
}
