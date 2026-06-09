import { cn } from "@/products/analyst/lib/utils";
import { ArrowUpRight, TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

export function KpiCard({
  label, value, delta, deltaSuffix = "%", icon: Icon, deltaInverse, sparkline,
}: {
  label: string;
  value: string;
  delta?: number;
  deltaSuffix?: string;
  icon?: LucideIcon;
  deltaInverse?: boolean; // true for metrics where increase is bad (e.g., STOP rate)
  sparkline?: React.ReactNode;
}) {
  const tone =
    delta === undefined || delta === 0
      ? "text-muted-foreground"
      : (delta > 0) !== !!deltaInverse
        ? "text-success"
        : "text-destructive";
  const TrendIcon = delta !== undefined && delta > 0 ? TrendingUp : TrendingDown;
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="h-3.5 w-3.5" />}
          <span className="uppercase tracking-wider text-[11px] font-medium">{label}</span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 opacity-40" />
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
        {delta !== undefined && (
          <div className={cn("text-xs font-medium flex items-center gap-0.5", tone)}>
            <TrendIcon className="h-3 w-3" />
            {delta > 0 ? "+" : ""}{delta}{deltaSuffix}
          </div>
        )}
      </div>
      {sparkline && <div className="mt-3 h-12 w-full">{sparkline}</div>}
    </Card>
  );
}
