import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/apps/compliance/api-console")({
  head: () => ({ meta: [{ title: "API Console — Alyson Compliance" }] }),
  component: ApiConsole,
});

const endpoints = [
  {
    method: "POST",
    path: "/api/compliance/landing-page/scan",
    title: "Landing Page Scan",
    desc: "Scan a URL for required disclosures, brand consistency, and consent surfaces.",
    request: { url: "https://example.com/landing", brand_id: "br_01", company_id: "co_001" },
    response: {
      landing_page_score: 94,
      status: "Approved",
      privacy_policy: true,
      terms: true,
      address: true,
      brand_consistent: true,
      https: true,
      recommended_fixes: [],
      screenshot_url: "https://cdn.alyson.ai/scans/lp_01.png",
    },
  },
  {
    method: "GET",
    path: "/api/compliance/company/{company_id}/readiness",
    title: "Company Readiness",
    desc: "Aggregate readiness across identity, documents, technical trust, and channels.",
    request: { company_id: "co_001" },
    response: {
      company_compliance_score: 92,
      vendor_readiness_score: 90,
      technical_trust_score: 88,
      sms_ready: true,
      ai_calling_ready: true,
      status: "Approved",
      blocking_issues: [],
      warnings: [],
      human_review_required: false,
    },
  },
  {
    method: "POST",
    path: "/api/compliance/consent/qa",
    title: "Consent QA",
    desc: "Inspect a consent checkbox for TCPA/vendor/carrier readiness.",
    request: { url: "https://example.com/signup" },
    response: {
      consent_score: 92,
      status: "Approved",
      checkbox_exists: true,
      sms_language: true,
      automated_language: true,
      frequency: true,
      rates_disclosure: true,
      opt_out: true,
      pre_checked: "planned",
      recommended_fixes: [],
    },
  },
  {
    method: "GET",
    path: "/api/compliance/vendor-readiness/{company_id}/{vendor_id}",
    title: "Vendor Readiness",
    desc: "Per-vendor checklist, missing evidence, and approval likelihood.",
    request: { company_id: "co_001", vendor_id: "v_twilio" },
    response: {
      vendor_readiness_score: 92,
      approval_likelihood: 94,
      status: "Ready",
      missing_evidence: [],
      recommended_fixes: [],
      explainability: "All Twilio TFV fields present and consistent.",
    },
  },
  {
    method: "POST",
    path: "/api/compliance/pre-launch-check",
    title: "Pre-Launch Compliance Check",
    desc: "Used by Alyson SMS Analyst, AI Calling, and other channels before send.",
    request: { company_id: "co_001", brand_id: "br_01", landing_url: "https://northwind-energy.com/get-quote", channel: "SMS" },
    response: {
      can_use: true,
      company_compliance_score: 92,
      landing_page_score: 94,
      consent_score: 92,
      vendor_readiness_score: 90,
      technical_trust_score: 88,
      status: "Approved",
      blocking_issues: [],
      warnings: [],
      recommended_fixes: [],
      explainability: "All required signals pass. Safe to send.",
      human_review_required: false,
    },
  },
];

function methodColor(m: string) {
  if (m === "GET") return "bg-info/15 text-info-foreground border-info/30";
  if (m === "POST") return "bg-success/15 text-success border-success/20";
  return "bg-warning/15 text-warning-foreground border-warning/30";
}

function ApiConsole() {
  return (
    <div>
      <PageHeader
        title="API Console"
        description="Alyson Compliance is API-first. SMS Analyst, AI Calling, and future channel products call these endpoints before launch."
      />
      <div className="space-y-4 p-6">
        {endpoints.map((e) => (
          <Card key={e.path}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs ${methodColor(e.method)}`}>
                  {e.method}
                </span>
                <code className="font-mono text-sm">{e.path}</code>
                <span className="ml-2 font-normal text-muted-foreground">— {e.title}</span>
              </CardTitle>
              <p className="text-xs text-muted-foreground">{e.desc}</p>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Request</div>
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-foreground"><code>{JSON.stringify(e.request, null, 2)}</code></pre>
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Response</div>
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-foreground"><code>{JSON.stringify(e.response, null, 2)}</code></pre>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
