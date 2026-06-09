import { cn } from "@/products/analyst/lib/utils";
import type { ReactNode } from "react";

type Tone = "neutral" | "brand" | "success" | "warning" | "destructive";

const tones: Record<Tone, string> = {
  neutral: "bg-muted text-foreground border-border",
  brand: "bg-primary/10 text-primary border-primary/20",
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/10 text-warning-foreground border-warning/30",
  destructive: "bg-destructive/10 text-destructive border-destructive/20",
};

export function Badge({
  tone = "neutral", children, className,
}: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 h-6 px-2 rounded-full text-xs font-medium border",
      tones[tone], className,
    )}>
      {children}
    </span>
  );
}

export function statusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (["healthy", "active", "approved", "safe", "low", "low risk", "compliant", "profitable"].includes(s)) return "success";
  if (["warning", "warming", "needs review", "medium", "medium risk"].includes(s)) return "warning";
  if (["critical", "at risk", "blocked", "high", "high risk", "not profitable", "paused"].includes(s)) return "destructive";
  return "neutral";
}
