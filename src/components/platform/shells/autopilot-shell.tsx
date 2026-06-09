import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3, Key, Layers, Map, Megaphone, Rocket, Settings, ShieldOff, Users,
} from "lucide-react";
import { PlatformTopbar } from "@/components/platform/platform-topbar";
import { cn } from "@/lib/utils";

const BASE = "/apps/autopilot";

const nav = [
  { to: BASE, label: "Dashboard", icon: Rocket, exact: true },
  { to: `${BASE}/campaigns`, label: "Campaigns", icon: Megaphone },
  { to: `${BASE}/sequences`, label: "Sequences", icon: Layers },
  { to: `${BASE}/audience`, label: "Audience", icon: Users },
  { to: `${BASE}/suppression`, label: "Suppression", icon: ShieldOff },
  { to: `${BASE}/reports`, label: "Reports", icon: BarChart3 },
  { to: `${BASE}/platforms`, label: "Platforms", icon: Settings },
  { to: `${BASE}/api-settings`, label: "API Settings", icon: Key },
  { to: `${BASE}/roadmap`, label: "Roadmap", icon: Map },
];

export function AutopilotShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <PlatformTopbar />
      <div className="flex flex-1 min-h-0">
        <aside className="w-56 shrink-0 border-r border-sidebar-border bg-sidebar">
          <div className="px-4 py-3 border-b border-sidebar-border">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Product</div>
            <div className="text-sm font-semibold">SMS Autopilot</div>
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
