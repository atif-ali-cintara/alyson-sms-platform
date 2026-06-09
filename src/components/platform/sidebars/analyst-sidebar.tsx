import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bot, FileBarChart, LayoutDashboard, Megaphone, MessageSquareText,
  Phone, Server, Settings, ShieldCheck, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const BASE = "/apps/analyst";

const groups = [
  {
    label: "OVERVIEW",
    items: [{ to: BASE, label: "Overview", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "SMS INTELLIGENCE",
    items: [
      { to: `${BASE}/campaigns`, label: "Campaigns", icon: Megaphone },
      { to: `${BASE}/recommendations`, label: "Recommendations", icon: Sparkles },
      { to: `${BASE}/phone-numbers`, label: "Phone Numbers", icon: Phone },
      { to: `${BASE}/platforms`, label: "Platforms", icon: Server },
      { to: `${BASE}/creative`, label: "Creative Intelligence", icon: MessageSquareText },
    ],
  },
  {
    label: "TRUST",
    items: [
      { to: `${BASE}/compliance`, label: "Compliance Checks", icon: ShieldCheck },
      { to: "/apps/compliance", label: "Compliance Agent →", icon: ShieldCheck },
    ],
  },
  {
    label: "ANALYTICS",
    items: [
      { to: `${BASE}/copilot`, label: "AI Copilot", icon: Bot },
      { to: `${BASE}/reports`, label: "Reports", icon: FileBarChart },
    ],
  },
  {
    label: "SETTINGS",
    items: [
      { to: `${BASE}/settings`, label: "Settings", icon: Settings },
      { to: `${BASE}/account`, label: "Account", icon: Settings },
    ],
  },
] as const;

export function AnalystSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="w-60 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col h-[calc(100vh-var(--shell-header-h,3.5rem))] sticky top-[var(--shell-header-h,3.5rem)]">
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Product</div>
        <div className="text-sm font-semibold">SMS Analyst</div>
      </div>
      <nav className="flex-1 overflow-y-auto pb-4">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="px-4 pt-4 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              {g.label}
            </div>
            <ul>
              {g.items.map((item) => {
                const active = "exact" in item && item.exact
                  ? pathname === item.to
                  : pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={cn(
                        "mx-2 px-3 h-9 rounded-md flex items-center gap-2.5 text-sm transition-colors",
                        active
                          ? "bg-nav-active-bg text-nav-active-text"
                          : "bg-nav-idle-bg text-nav-idle-text hover:bg-nav-hover-bg hover:text-nav-hover-text",
                      )}
                    >
                      <Icon className={cn("h-4 w-4", active ? "text-nav-active-icon" : "text-nav-idle-icon")} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
