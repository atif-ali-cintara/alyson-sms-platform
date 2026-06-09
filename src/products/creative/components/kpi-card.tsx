import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/products/creative/lib/utils";

interface Props {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger" | "info";
  className?: string;
}

const toneMap: Record<NonNullable<Props["tone"]>, string> = {
  default: "text-foreground",
  success: "text-[color:var(--success)]",
  warning: "text-[color:var(--warning)]",
  danger: "text-destructive",
  info: "text-[color:var(--info)]",
};

export function KpiCard({ label, value, hint, tone = "default", className }: Props) {
  return (
    <Card className={cn("shadow-sm", className)}>
      <CardContent className="p-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className={cn("mt-1 text-2xl font-semibold tabular-nums", toneMap[tone])}>{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}
