import { useState } from "react";
import { format, subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { cn } from "@/products/analyst/lib/utils";

const PRESETS = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
] as const;

export type OverviewRange = { from: string; to: string; label: string };

type Props = {
  value: OverviewRange;
  onChange: (range: OverviewRange) => void;
};

export function DateRangePicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<DateRange | undefined>({
    from: new Date(value.from),
    to: new Date(value.to),
  });

  const applyRange = (from: Date, to: Date, label: string) => {
    const next = { from: format(from, "yyyy-MM-dd"), to: format(to, "yyyy-MM-dd"), label };
    onChange(next);
    setRange({ from, to });
    setOpen(false);
  };

  const applyPreset = (days: number, label: string) => {
    const to = new Date();
    const from = subDays(to, days - 1);
    applyRange(from, to, label);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <CtaButton variant="secondary" type="button">
          <CalendarIcon className="h-3.5 w-3.5" />
          {value.label}
          <ChevronDown className="h-3.5 w-3.5" />
        </CtaButton>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <div className="flex flex-col sm:flex-row">
          <div className="border-b sm:border-b-0 sm:border-r border-border p-3 space-y-1 min-w-[140px]">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium px-2 pb-1">Presets</p>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={cn(
                  "w-full text-left text-sm px-2 py-1.5 rounded-md hover:bg-accent",
                  value.label === p.label && "bg-accent font-medium",
                )}
                onClick={() => applyPreset(p.days, p.label)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="p-3">
            <Calendar
              mode="range"
              selected={range}
              onSelect={(r) => {
                setRange(r);
                if (r?.from && r?.to) {
                  applyRange(r.from, r.to, `${format(r.from, "MMM d")} – ${format(r.to, "MMM d, yyyy")}`);
                }
              }}
              numberOfMonths={2}
              defaultMonth={range?.from}
            />
            {range?.from && !range?.to && (
              <p className="text-xs text-muted-foreground mt-2 px-1">Select end date</p>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
