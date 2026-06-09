import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/products/compliance/components/score-badge";
import { documents, companies, vendors } from "@/products/compliance/lib/mock-data";
import { FileText, Upload } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/documents")({
  head: () => ({ meta: [{ title: "Documents — Alyson Compliance" }] }),
  component: Documents,
});

function statusFor(s: string) {
  if (s === "Valid" || s === "Approved") return "Approved" as const;
  if (s === "Expiring Soon" || s === "Needs Review") return "Warning" as const;
  return "Critical" as const;
}

function Documents() {
  return (
    <div>
      <PageHeader
        title="Document Evidence Locker"
        description="EIN letters, leases, utility bills, DBAs, trademarks, and vendor approvals — linked to companies, brands, and issues."
        actions={<Button size="sm" onClick={() => toast.success("Upload coming soon")}><Upload className="mr-1 h-4 w-4" /> Upload</Button>}
      />
      <div className="p-6">
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Linked to</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => {
                  const co = companies.find((c) => c.id === d.companyId);
                  const v = vendors.find((x) => x.id === d.vendorId);
                  return (
                    <tr key={d.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{d.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{d.type}</td>
                      <td className="px-4 py-3 text-xs">{co?.legalName}{v ? ` · ${v.name}` : ""}</td>
                      <td className="px-4 py-3 text-xs">{d.owner}</td>
                      <td className="px-4 py-3 text-xs">{d.uploadedAt}</td>
                      <td className="px-4 py-3 text-xs">{d.expiresAt ?? "—"}</td>
                      <td className="px-4 py-3"><StatusBadge status={statusFor(d.status)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
