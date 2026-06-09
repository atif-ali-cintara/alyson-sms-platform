import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtNum(n: number, opts: { compact?: boolean; decimals?: number } = {}) {
  const { compact, decimals = 0 } = opts;
  if (compact) {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(n);
}

export function fmtPct(n: number, decimals = 1) {
  return `${n.toFixed(decimals)}%`;
}

export function fmtUSD(n: number, compact = false) {
  if (compact) return `$${fmtNum(n, { compact: true })}`;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}
