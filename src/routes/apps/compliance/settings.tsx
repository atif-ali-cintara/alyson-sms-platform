import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/settings")({
  head: () => ({ meta: [{ title: "Settings — Alyson Compliance" }] }),
  component: Settings,
});

function Settings() {
  return (
    <div>
      <PageHeader title="Settings" description="Compliance scoring weights, vendor rules, channel rules, and review workflow." />
      <div className="grid gap-4 p-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Compliance scoring weights</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Weight label="Identity" defaultValue={25} />
            <Weight label="Address" defaultValue={15} />
            <Weight label="Documents" defaultValue={20} />
            <Weight label="Technical Trust" defaultValue={20} />
            <Weight label="Vendor Readiness" defaultValue={20} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Vendor rules</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Toggle label="Block submission if EIN unverified" defaultChecked />
            <Toggle label="Require trademark for DBA brands" defaultChecked />
            <Toggle label="Reject free email domains" defaultChecked />
            <Toggle label="Auto-generate vendor packet on Ready" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Channel rules</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Toggle label="SMS — require consent score ≥ 80" defaultChecked />
            <Toggle label="AI Calling — require recording disclosure" defaultChecked />
            <Toggle label="Email — require SPF + DKIM + DMARC" defaultChecked />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Document requirements</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Toggle label="EIN letter" defaultChecked />
            <Toggle label="Lease or utility bill" defaultChecked />
            <Toggle label="DBA filings for all brands" defaultChecked />
            <Toggle label="Trademark certificates (if applicable)" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Expiration alerts</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <FieldRow label="Alert window (days)" defaultValue={30} />
            <FieldRow label="Critical window (days)" defaultValue={7} />
            <Toggle label="Email assigned owner" defaultChecked />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Override permissions</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Toggle label="Allow analyst overrides for Warnings" defaultChecked />
            <Toggle label="Require architect approval for Critical overrides" defaultChecked />
            <Toggle label="Require written reason for any override" defaultChecked />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>API keys</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2">
              <Input readOnly value="sk_live_••••••••••••••••a1b2" className="font-mono text-xs" />
              <Button variant="outline" size="sm" onClick={() => toast.success("Rotated")}>Rotate</Button>
            </div>
            <p className="text-xs text-muted-foreground">Used by SMS Analyst, AI Calling dashboards, and other channel products.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Webhooks</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Input placeholder="https://your-app.com/hooks/compliance" />
            <Toggle label="Send on score changes" defaultChecked />
            <Toggle label="Send on Critical issues" defaultChecked />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Weight({ label, defaultValue }: { label: string; defaultValue: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label className="text-sm">{label}</Label>
      <Input type="number" defaultValue={defaultValue} className="w-24" min={0} max={100} />
    </div>
  );
}
function Toggle({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label className="text-sm">{label}</Label>
      <Switch defaultChecked={defaultChecked} />
    </div>
  );
}
function FieldRow({ label, defaultValue }: { label: string; defaultValue: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label className="text-sm">{label}</Label>
      <Input type="number" defaultValue={defaultValue} className="w-24" />
    </div>
  );
}
