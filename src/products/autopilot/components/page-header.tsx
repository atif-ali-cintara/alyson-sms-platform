import { ReactNode } from "react";

export function PageHeader({
  title, subtitle, action, meta,
}: { title: string; subtitle?: string; action?: ReactNode; meta?: ReactNode }) {
  return (
    <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl tracking-tight font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        {meta && <div className="mt-2">{meta}</div>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}
