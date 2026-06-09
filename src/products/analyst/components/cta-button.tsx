import { cn } from "@/products/analyst/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "dropdown" | "dropdown-active";

const base =
  "inline-flex items-center gap-1.5 rounded-md border text-xs font-bold transition-colors px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const variants: Record<Variant, string> = {
  primary: "bg-[#2C65E6] border-[#2C65E6] text-white hover:bg-[#4174E8] hover:border-[#4174E8]",
  secondary: "bg-white border-[#DEE2E8] text-[#0D111A] hover:bg-[#E9EFFB]",
  dropdown: "bg-white border-[#DEE2E8] text-[#0D111A] hover:bg-[#E9EFFB]",
  "dropdown-active": "bg-tab-active-bg border-tab-active-stroke text-tab-active-text",
};

export function CtaButton({
  variant = "primary", className, children, ...props
}: { variant?: Variant; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, variants[variant], className)} {...props}>
      {children}
    </button>
  );
}
