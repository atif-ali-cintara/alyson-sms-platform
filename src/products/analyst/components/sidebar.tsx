import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Megaphone, Sparkles, Phone, Server, MessageSquareText,
  ShieldCheck, Bot, FileBarChart, Settings,
} from "lucide-react";
import { cn } from "@/products/analyst/lib/utils";

const groups = [
  {
    label: "OVERVIEW",
    items: [{ to: "/", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "SMS INTELLIGENCE",
    items: [
      { to: "/campaigns", label: "Campaigns", icon: Megaphone },
      { to: "/recommendations", label: "Recommendations", icon: Sparkles },
      { to: "/phone-numbers", label: "Phone Numbers", icon: Phone },
      { to: "/platforms", label: "Platforms", icon: Server },
      { to: "/creative", label: "Creative Intelligence", icon: MessageSquareText },
    ],
  },
  {
    label: "TRUST",
    items: [{ to: "/compliance", label: "Compliance Checks", icon: ShieldCheck }],
  },
  {
    label: "ANALYTICS",
    items: [
      { to: "/copilot", label: "AI Copilot", icon: Bot },
      { to: "/reports", label: "Reports", icon: FileBarChart },
    ],
  },
  {
    label: "SETTINGS",
    items: [{ to: "/settings", label: "Settings", icon: Settings }],
  },
] as const;

export function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <aside className="w-60 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-3 px-4" style={{ height: "var(--shell-header-h)" }}>
        <img
          src="/alyson-logo.svg"
          alt="Alyson"
          className="h-8 w-8 shrink-0 rounded-md"
          width={32}
          height={32}
        />
        <div className="leading-tight">
          <div className="text-sm font-semibold">Alyson</div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">SMS Analyst</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto pb-4">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="px-4 pt-5 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              {g.label}
            </div>
            <ul>
              {g.items.map((item) => {
                const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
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
                      <Icon
                        className={cn(
                          "h-4 w-4",
                          active ? "text-nav-active-icon" : "text-nav-idle-icon",
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3 flex items-center gap-2 text-xs text-muted-foreground">
        <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
        Pipeline live · v1.0
      </div>
    </aside>
  );
}
