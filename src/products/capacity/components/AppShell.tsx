import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Server,
  ShieldCheck,
  ShieldAlert,
  Megaphone,
  Users,
  BarChart3,
  Search,
  Bell,
  ListChecks,
  FileSignature,
  FileWarning,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/products/capacity/lib/utils";
import logoUrl from "@/products/capacity/assets/alyson-logo.svg";

type NavItem = { title: string; url: string; icon: React.ComponentType<{ className?: string }> };

const groups: { title: string; items: NavItem[] }[] = [
  { title: "Overview", items: [{ title: "Dashboard", url: "/", icon: LayoutDashboard }] },
  {
    title: "Operations",
    items: [
      { title: "Capacity", url: "/capacity", icon: Server },
      { title: "Compliance", url: "/compliance", icon: ShieldCheck },
      { title: "Carrier Risk", url: "/risk", icon: ShieldAlert },
      { title: "Campaigns", url: "/campaigns", icon: Megaphone },
      { title: "Audiences", url: "/audiences", icon: Users },
    ],
  },
  {
    title: "Governance",
    items: [
      { title: "Projects & Tasks", url: "/projects", icon: ListChecks },
      { title: "Carrier Agreements", url: "/agreements", icon: FileSignature },
      { title: "Direct 10DLC Registry", url: "/registry", icon: ClipboardList },
      { title: "Suspension Logs", url: "/suspensions", icon: FileWarning },
    ],
  },
  { title: "Analytics", items: [{ title: "Reports", url: "/reports", icon: BarChart3 }] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div
        className="flex shrink-0 items-center gap-3 border-b border-sidebar-border"
        style={{ height: "var(--shell-header-h)", paddingInline: "var(--shell-header-px)" }}
      >
        <img src={logoUrl} alt="Alyson" className="h-8 w-8 rounded-md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold leading-tight text-brand">Alyson</div>
          <div className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Capacity Planner
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.title} className="mb-5">
            <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {group.title}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.url;
                const Icon = item.icon;
                return (
                  <li key={item.url}>
                    <Link
                      to={item.url}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-nav-active-bg font-semibold text-nav-active-text"
                          : "bg-nav-idle-bg text-nav-idle-text hover:bg-nav-hover-bg hover:text-nav-hover-text",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 transition-colors",
                          active
                            ? "text-nav-active-icon"
                            : "text-nav-idle-icon group-hover:text-nav-hover-icon",
                        )}
                      />
                      <span>{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold text-brand">
            RV
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-brand">RevX Ops</div>
            <div className="truncate text-xs text-muted-foreground">Admin · alyson.ai</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function TopBar() {
  return (
    <header
      className="flex shrink-0 items-center gap-4 border-b border-border bg-card"
      style={{ height: "var(--shell-header-h)", paddingInline: "var(--shell-header-px)" }}
    >
      <div className="flex min-w-0 flex-1 items-center">
        <div
          className="flex w-full items-center gap-2.5"
          style={{
            height: "var(--search-h)",
            maxWidth: "var(--search-max-w)",
            paddingInline: "16px",
            background: "var(--search-bg)",
            border: "1px solid var(--search-border)",
            borderRadius: "var(--search-radius)",
          }}
        >
          <Search className="h-[18px] w-[18px] shrink-0" style={{ color: "var(--search-placeholder)" }} />
          <input
            placeholder="Search campaigns, drops, phone numbers, replies…"
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <kbd
            className="shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-medium"
            style={{ borderColor: "var(--search-border)", background: "#F3F4F6", color: "#6B7280" }}
          >
            ⌘K
          </kbd>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex items-center gap-2 rounded-full border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-medium text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Pipeline live
        </span>
        <button
          aria-label="Notifications"
          className="relative rounded-full border border-border bg-card p-2 text-muted-foreground hover:text-foreground"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-brand">
          RV
        </div>
      </div>
    </header>
  );
}
