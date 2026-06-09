import { Sparkles } from "lucide-react";
import { Card } from "./card";
import type { ReactNode } from "react";

export function AiSummaryCard({ children, title = "AI Analyst Summary" }: { children: ReactNode; title?: string }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-3 p-5 bg-gradient-to-br from-primary/5 to-transparent">
        <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">{title}</h3>
            <span className="inline-flex items-center gap-1 h-5 px-1.5 rounded-full text-[10px] font-medium border bg-primary/10 text-primary border-primary/20">
              Live
            </span>
          </div>
          <div className="mt-1.5 text-sm text-foreground/90 leading-relaxed">{children}</div>
        </div>
      </div>
    </Card>
  );
}
