import { cn } from "@/products/compliance/lib/utils";
import { scoreColor, statusVariant, type Status } from "@/products/compliance/lib/mock-data";

const colorClasses = {
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/15 text-warning-foreground border-warning/30",
  destructive: "bg-destructive/10 text-destructive border-destructive/20",
  info: "bg-info/15 text-info-foreground border-info/30",
  secondary: "bg-secondary text-secondary-foreground border-border",
} as const;

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const c = scoreColor(score);
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums",
        colorClasses[c],
        className,
      )}
    >
      {score}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: Status | string; className?: string }) {
  const v = statusVariant(status as Status);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        colorClasses[v],
        className,
      )}
    >
      {status}
    </span>
  );
}

export function ScoreBar({ score, label }: { score: number; label?: string }) {
  const c = scoreColor(score);
  const fill =
    c === "success" ? "bg-success"
    : c === "info" ? "bg-info"
    : c === "warning" ? "bg-warning"
    : "bg-destructive";
  return (
    <div className="space-y-1">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-semibold tabular-nums">{score}</span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-all", fill)} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}
