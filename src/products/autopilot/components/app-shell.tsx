import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Megaphone, ListOrdered, Users, Ban, Settings2, KeyRound,
  BarChart3, Compass, Database, FlaskConical, ShieldCheck, Cog, Search,
} from "lucide-react";
import { cn } from "@/products/autopilot/lib/utils";
import logoUrl from "@/products/autopilot/assets/alyson-logo.svg";

type Item = { label: string; to: string; icon: React.ComponentType<{ className?: string }>; disabled?: boolean };
type Group = { label: string; items: Item[] };

const groups: Group[] = [
  { label: "Overview", items: [
    { label: "Dashboard", to: "/", icon: LayoutDashboard },
  ]},
  { label: "Campaigns", items: [
    { label: "Campaigns", to: "/campaigns", icon: Megaphone },
    { label: "Sequences", to: "/sequences", icon: ListOrdered },
  ]},
  { label: "Audiences", items: [
    { label: "Audience library", to: "/audience", icon: Users },
    { label: "Suppression list", to: "/suppression", icon: Ban },
  ]},
  { label: "Analytics", items: [
    { label: "Reports", to: "/reports", icon: BarChart3 },
  ]},
  { label: "Data", items: [
    { label: "Audience library", to: "/audience", icon: Database },
  ]},
  { label: "Experimentation", items: [
    { label: "A/B creatives", to: "#", icon: FlaskConical, disabled: true },
  ]},
  { label: "Trust", items: [
    { label: "Suppression list", to: "/suppression", icon: ShieldCheck },
  ]},
  { label: "Engineering", items: [
    { label: "Platform settings", to: "/platforms", icon: Settings2 },
    { label: "API settings", to: "/api-settings", icon: KeyRound },
  ]},
  { label: "Settings", items: [
    { label: "Roadmap", to: "/roadmap", icon: Compass },
    { label: "Workspace", to: "#", icon: Cog, disabled: true },
  ]},
];

function NavItem({ item, active }: { item: Item; active: boolean }) {
  const cls = cn(
    "mx-2 px-3 h-9 rounded-md flex items-center gap-2.5 text-sm transition-colors",
    item.disabled
      ? "text-muted-foreground/60 cursor-not-allowed"
      : active
        ? "bg-nav-active-bg text-nav-active-text"
        : "bg-nav-idle-bg text-nav-idle-text hover:bg-nav-hover-bg hover:text-nav-hover-text",
  );
  const iconCls = cn("h-4 w-4", item.disabled ? "" : active ? "text-nav-active-icon" : "text-nav-idle-icon group-hover:text-nav-hover-icon");
  if (item.disabled) {
    return <div className={cls}><item.icon className={iconCls} /><span>{item.label}</span></div>;
  }
  return (
    <Link to={item.to} className={cn(cls, "group")}>
      <item.icon className={iconCls} />
      <span>{item.label}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen w-full flex bg-background">
      <aside className="w-60 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        <div className="flex items-center gap-3 px-4" style={{ height: "var(--shell-header-h)" }}>
          <img src={logoUrl} alt="Alyson" className="w-8 h-8" />
          <div className="leading-tight">
            <div className="text-sm font-semibold text-foreground">SMS Auto-Pilot</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Campaign Ops</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto pb-4">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="px-4 pt-5 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{g.label}</div>
              {g.items.map((it) => {
                const active = it.to !== "#" && (it.to === "/" ? path === "/" : path === it.to || path.startsWith(it.to + "/"));
                return <NavItem key={it.label + it.to} item={it} active={active} />;
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold">AD</div>
            <div className="leading-tight">
              <div className="text-foreground text-xs font-medium">Admin user</div>
              <div>Role: Admin</div>
            </div>
          </div>
        </div>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-border bg-card flex items-center px-6" style={{ height: "var(--shell-header-h)" }}>
          <div className="flex items-center w-full max-w-[720px] h-11 rounded-md border border-border bg-card px-3 gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-[#9AA1AC]"
              placeholder="Search by campaign, drop ID, phone, audience…"
            />
            <kbd className="text-[10px] text-muted-foreground border border-border rounded px-1.5 py-0.5">⌘K</kbd>
          </div>
        </header>
        <main className="flex-1 min-w-0">
          <div className="max-w-[1440px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
