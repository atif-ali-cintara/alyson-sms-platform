import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScoreBadge, StatusBadge } from "@/products/compliance/components/score-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { companies } from "@/products/compliance/lib/mock-data";
import { Search } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/companies/")({
  head: () => ({ meta: [{ title: "Companies — Alyson Compliance" }] }),
  component: Companies,
});

function Companies() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");

  const rows = companies.filter((c) => {
    if (q && !(`${c.legalName} ${c.dbas.join(" ")}`).toLowerCase().includes(q.toLowerCase())) return false;
    if (status !== "all" && c.status !== status) return false;
    if (channel !== "all" && !c.channels.includes(channel as never)) return false;
    return true;
  });

  return (
    <div>
      <PageHeader title="Companies" description={`${companies.length} companies tracked across SMS, AI Calling, and other outbound channels.`} />
      <div className="space-y-4 p-6">
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 p-3">
            <div className="relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or DBA…" className="pl-8" />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Ready">Ready</SelectItem>
                <SelectItem value="Needs Review">Needs Review</SelectItem>
                <SelectItem value="Warning">Warning</SelectItem>
                <SelectItem value="Blocked">Blocked</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Channel" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All channels</SelectItem>
                <SelectItem value="SMS">SMS</SelectItem>
                <SelectItem value="AI Calling">AI Calling</SelectItem>
                <SelectItem value="Email">Email</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">EIN</th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Docs</th>
                  <th className="px-4 py-3 text-right">Compliance</th>
                  <th className="px-4 py-3 text-right">Vendor</th>
                  <th className="px-4 py-3 text-right">Technical</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Next action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to="/apps/compliance/companies/$id" params={{ id: c.id }} className="font-medium text-foreground hover:underline">
                        {c.legalName}
                      </Link>
                      <div className="text-xs text-muted-foreground">{c.dbas.join(" · ")}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{c.ein}</td>
                    <td className="px-4 py-3 text-xs">{c.ageYears}y</td>
                    <td className="px-4 py-3 text-xs">{c.addressStatus}</td>
                    <td className="px-4 py-3 text-xs">{c.websiteStatus}</td>
                    <td className="px-4 py-3 text-xs">{c.documentStatus}</td>
                    <td className="px-4 py-3 text-right"><ScoreBadge score={c.scores.compliance} /></td>
                    <td className="px-4 py-3 text-right"><ScoreBadge score={c.scores.vendor} /></td>
                    <td className="px-4 py-3 text-right"><ScoreBadge score={c.scores.technical} /></td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.nextAction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
