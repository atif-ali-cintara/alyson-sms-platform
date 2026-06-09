import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/products/autopilot/lib/utils";

type Point = { x: number; y: number };

function Sparkline({ data, color = "var(--primary)" }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const w = 120, h = 36;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts: Point[] = data.map((v, i) => ({
    x: (i / (data.length - 1)) * w,
    y: h - ((v - min) / range) * h,
  }));
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${d} L${w},${h} L0,${h} Z`;
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block">
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#spark)" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export function KpiCard({
  label, value, delta, deltaTone, icon: Icon, sparkline, suffix,
}: {
  label: string; value: string; delta?: string; deltaTone?: "success" | "destructive" | "muted";
  icon?: LucideIcon; sparkline?: number[]; suffix?: string;
}) {
  const tone = deltaTone === "destructive" ? "text-destructive" : deltaTone === "muted" ? "text-muted-foreground" : "text-success";
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <div className="text-2xl font-semibold tabular-nums text-foreground">{value}</div>
        {suffix && <div className="text-xs text-muted-foreground">{suffix}</div>}
      </div>
      {delta && <div className={cn("text-xs mt-0.5 tabular-nums", tone)}>{delta}</div>}
      {sparkline && <div className="mt-3 h-12"><Sparkline data={sparkline} /></div>}
    </div>
  );
}
