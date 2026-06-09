import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/products/compliance/components/score-badge";
import { issues as initialIssues, companies } from "@/products/compliance/lib/mock-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, ShieldAlert, UserCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/compliance/issues")({
  head: () => ({ meta: [{ title: "Issues & Review — Alyson Compliance" }] }),
  component: Issues,
});

function severityStatus(s: string) {
  if (s === "Critical") return "Critical" as const;
  if (s === "High") return "Warning" as const;
  if (s === "Medium") return "Needs Review" as const;
  return "In Progress" as const;
}

function Issues() {
  const [list, setList] = useState(initialIssues);
  const [filter, setFilter] = useState("all");

  const update = (id: string, patch: Partial<(typeof initialIssues)[number]>) => {
    setList((cur) => cur.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  };

  const rows = list.filter((i) => filter === "all" || i.status === filter);

  return (
    <div>
      <PageHeader
        title="Issues & Review"
        description="Scan → Score → Recommend → Human review → Approve. Critical issues block channel usage until reviewed."
      />
      <div className="space-y-4 p-6">
        <Card>
          <CardContent className="flex items-center gap-2 p-3">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All issues</SelectItem>
                <SelectItem value="Open">Open</SelectItem>
                <SelectItem value="In Review">In Review</SelectItem>
                <SelectItem value="Fixed">Fixed</SelectItem>
                <SelectItem value="Accepted Risk">Accepted Risk</SelectItem>
                <SelectItem value="Blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">{rows.length} issues</span>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {rows.map((i) => {
            const co = companies.find((c) => c.id === i.companyId);
            return (
              <Card key={i.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{i.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {co?.legalName ?? "—"} · {i.category} · Owner {i.owner} · Due {i.due}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={severityStatus(i.severity)} />
                      <StatusBadge status={i.status === "Fixed" ? "Approved" : i.status === "Accepted Risk" ? "Safe" : i.status === "Blocked" ? "Blocked" : "Needs Review"} />
                    </div>
                  </div>
                  <div className="text-sm">{i.fix}</div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => { update(i.id, { status: "Fixed", approved: true }); toast.success("Marked as fixed"); }}>
                      <CheckCircle2 className="mr-1 h-4 w-4" /> Mark fixed
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { update(i.id, { status: "Accepted Risk", approved: true }); toast.success("Risk accepted"); }}>
                      <ShieldAlert className="mr-1 h-4 w-4" /> Accept risk
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { update(i.id, { status: "In Review" }); toast.success("Sent for Bill/architect review"); }}>
                      <UserCheck className="mr-1 h-4 w-4" /> Send for review
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => toast.info("Override requires reason — UI placeholder")}>
                      Override…
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
