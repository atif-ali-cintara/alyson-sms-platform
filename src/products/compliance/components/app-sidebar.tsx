import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Building2, Tag, Globe, CheckSquare, ShieldCheck,
  FileText, Network, AlertTriangle, Sparkles, Code2, Settings,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import logo from "@/products/compliance/assets/alyson-logo.svg";

const items = [
  { title: "Overview", url: "/", icon: LayoutDashboard },
  { title: "Companies", url: "/companies", icon: Building2 },
  { title: "Brands", url: "/brands", icon: Tag },
  { title: "Landing Page QA", url: "/landing-qa", icon: Globe },
  { title: "Consent QA", url: "/consent-qa", icon: CheckSquare },
  { title: "Vendor Readiness", url: "/vendors", icon: ShieldCheck },
  { title: "Documents", url: "/documents", icon: FileText },
  { title: "Technical Trust", url: "/technical", icon: Network },
  { title: "Issues & Review", url: "/issues", icon: AlertTriangle },
  { title: "AI Copilot", url: "/copilot", icon: Sparkles },
  { title: "API Console", url: "/api-console", icon: Code2 },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (u: string) => (u === "/" ? path === "/" : path.startsWith(u));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2 px-2 py-1.5">
          <img src={logo} alt="Alyson" className="h-7 w-7" />
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold text-sidebar-foreground">Alyson</span>
            <span className="text-[11px] text-muted-foreground">Compliance API</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                    <Link to={item.url} className="flex items-center gap-2">
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
