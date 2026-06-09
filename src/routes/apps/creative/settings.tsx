import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/creative/settings")({
  head: () => ({ meta: [{ title: "Settings / Admin" }] }),
  component: Settings,
});

function Settings() {
  const [minDelivered, setMinDelivered] = useState(1000);
  const [weights, setWeights] = useState({
    rpm: 60, leadRate: 15, gaCtr: 10, deliver: 10,
    unsubRisk: 20, billing: 10, compliance: 10, fatigue: 10,
  });
  const [optOut, setOptOut] = useState("Reply STOP to opt out");
  const [api, setApi] = useState({
    baseUrl: "", apiKeyRef: "CREATIVE_API_KEY", model: "creative-v1", enabled: false,
  });

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings / Admin</h1>
        <p className="text-sm text-muted-foreground">Configure scoring, thresholds, defaults, and roles.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Scoring weights</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {([
            ["rpm", "RPM"], ["leadRate", "Lead rate"], ["gaCtr", "GA CTR"], ["deliver", "Deliverability"],
            ["unsubRisk", "Total known unsub risk (−)"], ["billing", "SMS billing risk (−)"],
            ["compliance", "Compliance risk (−)"], ["fatigue", "Fatigue risk (−)"],
          ] as const).map(([key, label]) => (
            <div key={key}>
              <div className="flex justify-between text-sm mb-1"><span>{label}</span><span className="tabular-nums">{weights[key]}%</span></div>
              <Slider value={[weights[key]]} max={100} step={5} onValueChange={(v) => setWeights({ ...weights, [key]: v[0] })} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Confidence threshold</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Label>Minimum delivered to recommend Scale</Label>
          <Input type="number" value={minDelivered} onChange={(e) => setMinDelivered(Number(e.target.value))} />
          <p className="text-xs text-muted-foreground">Creatives below this volume show “Insufficient Data”, never “Scale”.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Default opt-out phrase</CardTitle></CardHeader>
        <CardContent><Input value={optOut} onChange={(e) => setOptOut(e.target.value)} /></CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Creative API connection</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">Used by the AI Creative Generator to fetch model-generated SMS variants. Configure once your API is ready — the field for the API key will store a secret reference, not the raw key.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Base URL</Label>
              <Input placeholder="https://api.example.com/v1" value={api.baseUrl} onChange={(e) => setApi({ ...api, baseUrl: e.target.value })} />
            </div>
            <div>
              <Label>Model identifier</Label>
              <Input placeholder="creative-v1" value={api.model} onChange={(e) => setApi({ ...api, model: e.target.value })} />
            </div>
            <div>
              <Label>API key secret name</Label>
              <Input placeholder="CREATIVE_API_KEY" value={api.apiKeyRef} onChange={(e) => setApi({ ...api, apiKeyRef: e.target.value })} />
            </div>
            <div className="flex items-end">
              <Button variant="outline" disabled className="w-full">Test connection (configure later)</Button>
            </div>
          </div>
          <Badge variant="outline" className="text-muted-foreground">Disconnected — wire your endpoint to enable live generation</Badge>
        </CardContent>
      </Card>


      <Card>
        <CardHeader><CardTitle className="text-base">Roles & permissions</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {[
            ["Admin", "Full access, approve/reject actions, edit scoring, manage risky phrases"],
            ["Analyst", "Import data, generate creatives, send items for approval"],
            ["Campaign Manager", "View recommendations, export campaign mix, approve campaign-ready creatives"],
            ["Viewer", "Read-only dashboard access"],
          ].map(([r, d]) => (
            <div key={r} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0">
              <div><div className="font-medium">{r}</div><div className="text-xs text-muted-foreground">{d}</div></div>
              <Badge variant="outline">Configured</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Separator />
      <div className="flex justify-end gap-2">
        <Button variant="outline">Reset</Button>
        <Button onClick={() => toast.success("Settings saved")}>Save changes</Button>
      </div>
    </div>
  );
}
