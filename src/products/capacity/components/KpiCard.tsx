import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/products/capacity/lib/utils";

export function KpiCard({
  label,
  icon: Icon,
  value,
  delta,
  deltaTone = "auto",
  sparkline,
  hint,
}: {
  label: string;
  icon: LucideIcon;
  value: string;
  delta?: string;
  deltaTone?: "auto" | "positive" | "negative" | "neutral" | "warning";
  sparkline?: React.ReactNode;
  hint?: string;
}) {
  const tone =
    deltaTone === "auto"
      ? delta?.startsWith("-")
        ? "negative"
        : delta
        ? "positive"
        : "neutral"
      : deltaTone;

  const deltaClass =
    tone === "positive"
      ? "text-success"
      : tone === "negative"
      ? "text-destructive"
      : tone === "warning"
      ? "text-warning"
      : "text-muted-foreground";

  return (
    <div className="group block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/30">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="uppercase tracking-wider">{label}</span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-80" />
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
        {delta && <span className={cn("text-xs font-medium tabular-nums", deltaClass)}>{delta}</span>}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      {sparkline && <div className="mt-3 h-12 w-full">{sparkline}</div>}
    </div>
  );
}
