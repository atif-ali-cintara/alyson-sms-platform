import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { useSettings } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/analyst/settings")({ component: SettingsPage });

const FIELDS: { key: string; label: string; section: string }[] = [
  { key: "stopRateWarning", label: "STOP rate alert (warning)", section: "campaign" },
  { key: "stopRateCritical", label: "STOP rate alert (critical)", section: "campaign" },
  { key: "deliveryFloor", label: "Delivery rate floor", section: "campaign" },
  { key: "profitabilityFloor", label: "Profitability floor", section: "campaign" },
  { key: "complianceThreshold", label: "Compliance risk threshold", section: "campaign" },
  { key: "reputationFloor", label: "Reputation floor", section: "phone" },
  { key: "complaintCap", label: "Complaint rate cap", section: "phone" },
  { key: "phoneStopCap", label: "STOP rate cap", section: "phone" },
  { key: "autoRemoveRotation", label: "Auto-remove from rotation", section: "phone" },
  { key: "allowPlatformOverride", label: "Allow manual override", section: "platform" },
  { key: "autoSwitchDelivery", label: "Auto-switch on delivery <", section: "platform" },
  { key: "requireApproval", label: "AI recommendations require approval", section: "workflow" },
  { key: "autoPauseCritical", label: "Auto-pause critical", section: "workflow" },
];

function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings) setValues(settings);
  }, [settings]);

  if (isLoading) return <PageLoading />;

  const save = async () => {
    try {
      await api.updateSettings(values);
      toast.success("Settings saved");
    } catch {
      toast.error("Save failed");
    }
  };

  const renderSection = (section: string, title: string, subtitle?: string) => (
    <Card key={section}>
      <CardHeader title={title} subtitle={subtitle} />
      <div className="p-5 space-y-4">
        {FIELDS.filter((f) => f.section === section).map((f) => (
          <div key={f.key}>
            <label className="text-xs font-medium text-foreground mb-1.5 block">{f.label}</label>
            <input
              value={values[f.key] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
              className="h-9 px-3 text-sm rounded-md border border-input bg-card w-full outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        ))}
      </div>
    </Card>
  );

  return (
    <>
      <PageHeader title="Settings" subtitle="Thresholds, rules, roles, and approval workflow." actions={<CtaButton variant="primary" onClick={() => void save()}>Save changes</CtaButton>} />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {renderSection("campaign", "Campaign thresholds", "Trigger AI alerts and auto-recommendations.")}
        {renderSection("phone", "Phone number auto-pause rules")}
        {renderSection("platform", "Platform override rules")}
        {renderSection("workflow", "Approval workflow")}
        <Card>
          <CardHeader title="User roles" subtitle="Manage roles and privileges in Account settings (admins)." />
          <div className="p-5">
            <Link to="/apps/analyst/account" className="text-sm text-primary hover:underline font-medium">
              Open account & user management →
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}

