import type { ReactNode } from "react";

export function PageHeader({
  title, subtitle, actions,
}: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6 pb-4">
      <div>
        <h1 className="text-2xl tracking-tight font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground max-w-3xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
