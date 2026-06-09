import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle, BarChart3, FileText, Gauge, LayoutDashboard, Megaphone,
  ScrollText, ShieldCheck, Users, Workflow,
} from "lucide-react";
import { PlatformTopbar } from "@/components/platform/platform-topbar";
import { cn } from "@/lib/utils";

const BASE = "/apps/capacity";

const nav = [
  { to: BASE, label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: `${BASE}/capacity`, label: "Capacity", icon: Gauge },
  { to: `${BASE}/compliance`, label: "Reply Triage", icon: ShieldCheck },
  { to: `${BASE}/risk`, label: "Carrier Risk", icon: AlertTriangle },
  { to: `${BASE}/campaigns`, label: "Campaigns", icon: Megaphone },
  { to: `${BASE}/audiences`, label: "Audiences", icon: Users },
  { to: `${BASE}/projects`, label: "Projects", icon: Workflow },
  { to: `${BASE}/agreements`, label: "Agreements", icon: FileText },
  { to: `${BASE}/registry`, label: "10DLC Registry", icon: ScrollText },
  { to: `${BASE}/suspensions`, label: "Suspensions", icon: AlertTriangle },
  { to: `${BASE}/reports`, label: "Reports", icon: BarChart3 },
];

export function CapacityShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <PlatformTopbar />
      <div className="flex flex-1 min-h-0">
        <aside className="w-56 shrink-0 border-r border-sidebar-border bg-sidebar">
          <div className="px-4 py-3 border-b border-sidebar-border">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Product</div>
            <div className="text-sm font-semibold">Capacity Planner</div>
          </div>
          <nav className="p-2 space-y-0.5">
            {nav.map((item) => {
              const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                    active ? "bg-nav-active-bg text-nav-active-text" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
