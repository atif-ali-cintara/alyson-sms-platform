import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bot,
  Globe,
  Gauge,
  Palette,
  Rocket,
  ShieldCheck,
} from "lucide-react";

export interface AlysonProduct {
  id: string;
  name: string;
  tagline: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: string;
}

export const ALYSON_PRODUCTS: AlysonProduct[] = [
  {
    id: "analyst",
    name: "SMS Analyst",
    tagline: "Campaign intelligence",
    description: "Executive overview, campaign analytics, recommendations, and pre-send compliance gates.",
    href: "/apps/analyst",
    icon: BarChart3,
    color: "bg-amber-500/15 text-amber-700",
  },
  {
    id: "autopilot",
    name: "SMS Autopilot",
    tagline: "Campaign operations",
    description: "Audience pipelines, Klaviyo campaigns, sequences, suppression, and API integrations.",
    href: "/apps/autopilot",
    icon: Rocket,
    color: "bg-sky-500/15 text-sky-700",
  },
  {
    id: "compliance",
    name: "Compliance Agent",
    tagline: "Entity readiness",
    description: "Company, brand, landing page, consent, and vendor readiness — the source of truth for trust.",
    href: "/apps/compliance",
    icon: ShieldCheck,
    color: "bg-emerald-500/15 text-emerald-700",
  },
  {
    id: "creative",
    name: "Creative Compliance",
    tagline: "Message-level QA",
    description: "TCPA/CTIA creative scoring, risky phrase detection, AI rewrite, and multi-channel compliance.",
    href: "/apps/creative",
    icon: Palette,
    color: "bg-violet-500/15 text-violet-700",
  },
  {
    id: "capacity",
    name: "Capacity Planner",
    tagline: "Carrier operations",
    description: "Send capacity, 10DLC registry, carrier agreements, suspension logs, and reply triage.",
    href: "/apps/capacity",
    icon: Gauge,
    color: "bg-orange-500/15 text-orange-700",
  },
  {
    id: "domains",
    name: "Domain Hunter",
    tagline: "Domain research",
    description: "AI-powered domain discovery, semantic branch mapping, and multi-TLD availability checks.",
    href: "/apps/domains",
    icon: Globe,
    color: "bg-cyan-500/15 text-cyan-700",
  },
];

export function getProductFromPath(pathname: string): AlysonProduct | null {
  const match = ALYSON_PRODUCTS.find((p) => pathname.startsWith(p.href));
  return match ?? null;
}

export const PLATFORM_TAGLINE = "Your heaven of SMS products";
