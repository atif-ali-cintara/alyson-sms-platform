import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreBadge, StatusBadge } from "@/products/compliance/components/score-badge";
import { brands, companies } from "@/products/compliance/lib/mock-data";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/brands")({
  head: () => ({ meta: [{ title: "Brands — Alyson Compliance" }] }),
  component: Brands,
});

function Brands() {
  return (
    <div>
      <PageHeader title="Brands & Company Alignment" description="Brand-to-company mappings, trademark evidence, and the safest brand–company pairings for outbound channels." />
      <div className="space-y-4 p-6">
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-4 py-3">Mapped company</th>
                  <th className="px-4 py-3">Trademark</th>
                  <th className="px-4 py-3">Website alignment</th>
                  <th className="px-4 py-3 text-right">Pairing</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {brands.map((b) => {
                  const cs = b.companyIds.map((id) => companies.find((c) => c.id === id)?.legalName).join(", ");
                  return (
                    <tr key={b.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{b.name}</td>
                      <td className="px-4 py-3 text-xs">{cs}</td>
                      <td className="px-4 py-3 text-xs">{b.trademark}</td>
                      <td className="px-4 py-3 text-xs">{b.websiteAlignment}</td>
                      <td className="px-4 py-3 text-right"><ScoreBadge score={b.pairingScore} /></td>
                      <td className="px-4 py-3"><StatusBadge status={b.risk === "Low" ? "Safe" : b.risk === "Medium" ? "Warning" : "Critical"} /></td>
                      <td className="px-4 py-3"><StatusBadge status={b.recommended === "Use" ? "Approved" : b.recommended === "Caution" ? "Needs Review" : "Blocked"} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => (
            <Card key={b.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  {b.name} <ScoreBadge score={b.pairingScore} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="text-xs text-muted-foreground">{companies.find((c) => c.id === b.companyIds[0])?.legalName}</div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.risk === "Low" ? "Safe" : b.risk === "Medium" ? "Warning" : "Critical"} />
                  <StatusBadge status={b.recommended === "Use" ? "Approved" : b.recommended === "Caution" ? "Needs Review" : "Blocked"} />
                </div>
                <div className="flex items-start gap-2 rounded-md bg-muted/50 p-2 text-xs">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 text-primary" />
                  <span>{b.aiNote}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
