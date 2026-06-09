import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScoreBadge, StatusBadge, ScoreBar } from "@/products/compliance/components/score-badge";
import { companies, brands, documents, issues, vendorReadiness, vendors } from "@/products/compliance/lib/mock-data";
import { Sparkles, FileText, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/companies/$id")({
  head: ({ params }) => {
    const c = companies.find((x) => x.id === params.id);
    return { meta: [{ title: `${c?.legalName ?? "Company"} — Alyson Compliance` }] };
  },
  loader: ({ params }) => {
    const c = companies.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return c;
  },
  component: CompanyDetail,
  notFoundComponent: () => <div className="p-8 text-sm text-muted-foreground">Company not found.</div>,
});

function CompanyDetail() {
  const c = Route.useLoaderData();
  const companyBrands = brands.filter((b) => b.companyIds.includes(c.id));
  const companyDocs = documents.filter((d) => d.companyId === c.id);
  const companyIssues = issues.filter((i) => i.companyId === c.id);
  const companyVendor = vendorReadiness.filter((v) => v.companyId === c.id);

  const scoreItems = [
    { label: "Compliance", v: c.scores.compliance },
    { label: "Identity", v: c.scores.identity },
    { label: "Address", v: c.scores.address },
    { label: "Document", v: c.scores.document },
    { label: "Vendor Readiness", v: c.scores.vendor },
    { label: "Technical Trust", v: c.scores.technical },
    { label: "SMS Readiness", v: c.scores.sms },
    { label: "AI Calling Readiness", v: c.scores.aiCalling },
  ];

  return (
    <div>
      <PageHeader
        title={c.legalName}
        description={`${c.dbas.join(" · ")} · ${c.address}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm"><Link to="/apps/compliance/companies"><ArrowLeft className="mr-1 h-4 w-4" /> All companies</Link></Button>
            <StatusBadge status={c.status} />
            <ScoreBadge score={c.scores.compliance} className="text-sm" />
          </>
        }
      />
      <div className="space-y-6 p-6">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Identity</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <Field k="Legal name" v={c.legalName} />
              <Field k="DBA / Brand names" v={c.dbas.join(", ")} />
              <Field k="EIN / Tax ID" v={c.ein} />
              <Field k="Company age" v={`${c.ageYears} years`} />
              <Field k="Created" v={c.createdDate} />
              <Field k="Address" v={`${c.address} (${c.addressStatus})`} />
              <Field k="Office type" v={c.officeType} />
              <Field k="Utility bill" v={c.utilityBill} />
              <Field k="Lease" v={c.lease} />
              <Field k="Website" v={`${c.website} · ${c.websiteStatus}`} />
              <Field k="Email domain" v={c.emailDomain} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Scores</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {scoreItems.map((s) => <ScoreBar key={s.label} score={s.v} label={s.label} />)}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Next Best Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              {c.legalName} scores <span className="font-semibold text-foreground">{c.scores.compliance}</span> driven by{" "}
              {c.scores.document < 70 ? "incomplete documents, " : ""}
              {c.scores.technical < 70 ? "weak technical trust signals, " : ""}
              {c.scores.identity < 70 ? "identity gaps, " : ""}
              and current vendor readiness of {c.scores.vendor}.
            </p>
            <ul className="ml-5 list-disc space-y-1 text-foreground">
              <li>{c.nextAction}</li>
              {c.scores.document < 80 && <li>Refresh missing documents (lease, utility bill, DBA filings).</li>}
              {c.scores.technical < 80 && <li>Add SPF / DKIM / DMARC and verify HTTPS on the canonical domain.</li>}
              <li>Re-run landing page QA after fixes to lift SMS readiness above 90.</li>
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Brands</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {companyBrands.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <div className="text-sm font-medium">{b.name}</div>
                    <div className="text-xs text-muted-foreground">Trademark: {b.trademark} · {b.websiteAlignment}</div>
                  </div>
                  <ScoreBadge score={b.pairingScore} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Vendor readiness</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {companyVendor.length === 0 && <p className="text-sm text-muted-foreground">No vendor submissions yet.</p>}
              {companyVendor.map((v) => {
                const vendor = vendors.find((x) => x.id === v.vendorId);
                return (
                  <div key={v.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium">{vendor?.name} <span className="text-xs text-muted-foreground">· {vendor?.channel}</span></div>
                      <div className="flex items-center gap-2"><StatusBadge status={v.status} /><ScoreBadge score={v.score} /></div>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">Approval likelihood: {v.approvalLikelihood}%</div>
                    <div className="mt-1 text-xs">{v.nextStep}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Evidence</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {companyDocs.length === 0 && <p className="text-sm text-muted-foreground">No documents on file.</p>}
              {companyDocs.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="text-sm font-medium">{d.name}</div>
                      <div className="text-xs text-muted-foreground">{d.type}{d.expiresAt ? ` · expires ${d.expiresAt}` : ""}</div>
                    </div>
                  </div>
                  <StatusBadge status={d.status === "Valid" || d.status === "Approved" ? "Approved" : d.status === "Expiring Soon" ? "Warning" : "Critical"} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Issues</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {companyIssues.length === 0 && <p className="text-sm text-muted-foreground">No open issues.</p>}
              {companyIssues.map((i) => (
                <div key={i.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{i.title}</span>
                    <StatusBadge status={i.severity === "Critical" ? "Critical" : i.severity === "High" ? "Warning" : "Needs Review"} />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{i.fix}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Owner: {i.owner} · Due {i.due}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="mt-0.5 text-sm font-medium">{v}</div>
    </div>
  );
}
