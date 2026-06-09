import { cn } from "@/products/capacity/lib/utils";

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-border bg-card", className)}>{children}</div>;
}

export function CardHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-brand">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "success" | "warning" | "destructive" | "info" | "neutral";
  children: React.ReactNode;
}) {
  const map: Record<string, { wrap: string; dot: string }> = {
    success: { wrap: "bg-success/10 border-success/20 text-success", dot: "bg-success" },
    warning: { wrap: "bg-warning/10 border-warning/20 text-warning", dot: "bg-warning" },
    destructive: { wrap: "bg-destructive/10 border-destructive/20 text-destructive", dot: "bg-destructive" },
    info: { wrap: "bg-primary/10 border-primary/20 text-primary", dot: "bg-primary" },
    neutral: { wrap: "bg-muted border-border text-muted-foreground", dot: "bg-muted-foreground" },
  };
  const m = map[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        m.wrap,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {children}
    </span>
  );
}
