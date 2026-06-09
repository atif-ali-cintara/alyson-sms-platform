import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card, CardHeader } from "@/products/analyst/components/card";
import { Badge } from "@/products/analyst/components/badge";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { PageLoading } from "@/products/analyst/components/page-loading";
import { CustomReportDialog } from "@/products/analyst/components/custom-report-dialog";
import { useReports, useReportingSummary } from "@/products/analyst/lib/queries";
import { api } from "@/products/analyst/lib/api";
import {
  FileBarChart,
  Download,
  FileText,
  FileJson,
  SlidersHorizontal,
  Database,
  TrendingUp,
  DollarSign,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export const Route = createFileRoute("/apps/analyst/reports")({ component: ReportsPage });

function fmtMoney(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}k`;
  return `$${n.toFixed(0)}`;
}

function ReportsPage() {
  const { data: reports = [], isLoading, refetch } = useReports();
  const { data: summary, isLoading: summaryLoading } = useReportingSummary();
  const [customOpen, setCustomOpen] = useState(false);

  if (isLoading || summaryLoading) return <PageLoading />;

  const customReports = reports.filter((r) => r.type === "custom");
  const standardReports = reports.filter((r) => r.type !== "custom");
  const kpis = summary?.kpis;
  const range = summary?.dateRange;

  const download = async (id: number, format: "csv" | "json" | "pdf") => {
    try {
      const content = await api.downloadReport(id, format);
      const mime =
        format === "json" ? "application/json" : format === "pdf" ? "application/pdf" : "text/csv";
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${id}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()}`, {
        description: "Data sourced from reporting_data.csv",
      });
    } catch {
      toast.error("Download failed");
    }
  };

  return (
    <>
      <CustomReportDialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        onCreated={() => void refetch()}
        csvDateRange={range ? { from: range.from, to: range.to } : undefined}
      />
      <PageHeader
        title="Reports"
        subtitle="Live send, delivery, revenue, and lead metrics from your reporting export — 672 drops across Klaviyo campaigns."
        actions={
          <CtaButton variant="primary" onClick={() => setCustomOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Create custom report
          </CtaButton>
        }
      />
      <div className="px-6 pb-10 space-y-6">
        {kpis && range && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Database className="h-3.5 w-3.5" />
              <span>
                Source: <span className="font-medium text-foreground">reporting_data.csv</span> ·{" "}
                {range.dropCount} drops · {range.from} → {range.to}
              </span>
              <Badge tone="success">Live data</Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              <KpiTile icon={Send} label="Messages sent" value={kpis.messagesSent.toLocaleString()} />
              <KpiTile icon={TrendingUp} label="Delivery rate" value={`${kpis.deliveryRate}%`} />
              <KpiTile icon={TrendingUp} label="CTR" value={`${kpis.ctr}%`} />
              <KpiTile icon={DollarSign} label="Revenue" value={fmtMoney(kpis.revenue)} />
              <KpiTile icon={DollarSign} label="Net profit" value={fmtMoney(kpis.netProfit)} />
              <KpiTile label="Client leads" value={kpis.clientLeads.toLocaleString()} sub={`ROAS ${kpis.roas}×`} />
            </div>
            {summary.trend.length > 0 && (
              <Card className="p-4">
                <CardHeader title="Daily profit trend" subtitle="Aggregated from CSV by send date" />
                <div className="h-48 mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={summary.trend}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => fmtMoney(v)} />
                      <Tooltip formatter={(v: number) => fmtMoney(v)} />
                      <Line type="monotone" dataKey="profit" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
            {summary.topAccounts.length > 0 && (
              <Card>
                <CardHeader title="Top accounts by revenue" subtitle="Ardexa, RevX, and other accounts in your file" />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="px-5 py-2 font-medium">Account</th>
                        <th className="px-5 py-2 font-medium">Revenue</th>
                        <th className="px-5 py-2 font-medium">Spend</th>
                        <th className="px-5 py-2 font-medium">Profit</th>
                        <th className="px-5 py-2 font-medium">Leads</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.topAccounts.map((a) => (
                        <tr key={a.account} className="border-b border-border last:border-0">
                          <td className="px-5 py-2.5 font-medium">{a.account}</td>
                          <td className="px-5 py-2.5">{fmtMoney(a.revenue)}</td>
                          <td className="px-5 py-2.5 text-muted-foreground">{fmtMoney(a.spend)}</td>
                          <td className="px-5 py-2.5">{fmtMoney(a.profit)}</td>
                          <td className="px-5 py-2.5">{a.leads}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
            {summary.recentDrops.length > 0 && (
              <Card>
                <CardHeader title="Recent sends" subtitle="Latest drops in the selected date range" />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="px-5 py-2 font-medium">Drop</th>
                        <th className="px-5 py-2 font-medium">Date</th>
                        <th className="px-5 py-2 font-medium">Platform</th>
                        <th className="px-5 py-2 font-medium">Account</th>
                        <th className="px-5 py-2 font-medium">Sends</th>
                        <th className="px-5 py-2 font-medium">Revenue</th>
                        <th className="px-5 py-2 font-medium">Leads</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recentDrops.map((d) => (
                        <tr key={d.dropId} className="border-b border-border last:border-0">
                          <td className="px-5 py-2.5 font-mono text-xs">{d.dropId}</td>
                          <td className="px-5 py-2.5">{d.date}</td>
                          <td className="px-5 py-2.5">{d.platform}</td>
                          <td className="px-5 py-2.5">{d.account}</td>
                          <td className="px-5 py-2.5">{d.sends.toLocaleString()}</td>
                          <td className="px-5 py-2.5">{fmtMoney(d.revenue)}</td>
                          <td className="px-5 py-2.5">{d.leads}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </section>
        )}

        {customReports.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
              Your custom reports
              <Badge tone="brand">{customReports.length}</Badge>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {customReports.map((r) => (
                <ReportCard key={r.id} report={r} onDownload={download} isCustom />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-sm font-semibold mb-3">Standard report library</h2>
          <p className="text-xs text-muted-foreground mb-3">
            Downloads use your CSV data. Compliance API details and some reputation scores remain mock.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {standardReports.map((r) => (
              <ReportCard key={r.id} report={r} onDownload={download} />
            ))}
          </div>
        </section>

        {reports.length === 0 && (
          <Card className="p-8 text-center">
            <FileBarChart className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No reports yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Create a custom report with your own metrics, date range, filters, and export format.
            </p>
            <CtaButton variant="primary" className="mt-4" onClick={() => setCustomOpen(true)}>
              Create custom report
            </CtaButton>
          </Card>
        )}
      </div>
    </>
  );
}

function KpiTile({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon?: typeof Send;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card className="p-4">
      {Icon && <Icon className="h-4 w-4 text-primary mb-2" />}
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold mt-0.5">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </Card>
  );
}

function ReportCard({
  report,
  onDownload,
  isCustom,
}: {
  report: { id: number; title: string; description: string; type: string; generatedAt: string };
  onDownload: (id: number, format: "csv" | "json" | "pdf") => void;
  isCustom?: boolean;
}) {
  return (
    <Card className="p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <FileBarChart className="h-4 w-4" />
        </div>
        {isCustom && <Badge tone="brand">Custom</Badge>}
      </div>
      <h3 className="mt-3 text-sm font-semibold">{report.title}</h3>
      <p className="text-xs text-muted-foreground mt-1 flex-1">{report.description}</p>
      <div className="text-xs text-muted-foreground mt-3">
        {report.generatedAt ? `Generated ${new Date(report.generatedAt).toLocaleString()}` : "Uses live CSV data"}
      </div>
      <div className="flex gap-2 mt-4 justify-end flex-wrap">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <CtaButton variant="primary">
              <Download className="h-3.5 w-3.5" />
              Download
            </CtaButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => void onDownload(report.id, "csv")}>
              <Download className="h-4 w-4 mr-2" /> CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void onDownload(report.id, "json")}>
              <FileJson className="h-4 w-4 mr-2" /> JSON
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void onDownload(report.id, "pdf")}>
              <FileText className="h-4 w-4 mr-2" /> PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  );
}
