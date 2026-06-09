import { Badge } from "@/components/ui/badge";
import type { RiskLevel, Recommendation } from "@/products/creative/lib/mock-data";

const riskTone: Record<RiskLevel, string> = {
  "Low Risk": "bg-[color:var(--success)]/15 text-[color:var(--success)] border-[color:var(--success)]/30",
  "Medium Risk": "bg-[color:var(--warning)]/20 text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40",
  "High Risk": "bg-destructive/15 text-destructive border-destructive/30",
  "Critical": "bg-destructive text-destructive-foreground border-destructive",
  "Data Missing": "bg-muted text-muted-foreground border-border",
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <Badge variant="outline" className={riskTone[level]}>{level}</Badge>;
}

const recTone: Record<Recommendation, string> = {
  "Scale": "bg-[color:var(--success)] text-[color:var(--success-foreground)] border-transparent",
  "Keep Running": "bg-secondary text-secondary-foreground border-transparent",
  "Test More": "bg-[color:var(--info)]/15 text-[color:var(--info)] border-[color:var(--info)]/30",
  "Watch": "bg-[color:var(--warning)]/20 text-[color:var(--warning-foreground)] border-[color:var(--warning)]/40",
  "Strong but Risky": "bg-[color:var(--warning)]/25 text-[color:var(--warning-foreground)] border-[color:var(--warning)]/50",
  "Cooldown": "bg-muted text-foreground border-border",
  "Retire": "bg-destructive/15 text-destructive border-destructive/30",
  "Suspend Immediately": "bg-destructive text-destructive-foreground border-transparent",
  "Insufficient Data": "bg-muted text-muted-foreground border-border",
};

export function RecommendationBadge({ rec }: { rec: Recommendation }) {
  return <Badge variant="outline" className={recTone[rec]}>{rec}</Badge>;
}
