import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle, Building2, CheckSquare, Code2, FileText, Globe,
  LayoutDashboard, Network, Settings, ShieldCheck, Sparkles, Tag,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";

const BASE = "/apps/compliance";

const items = [
  { title: "Overview", url: BASE, icon: LayoutDashboard, exact: true },
  { title: "Companies", url: `${BASE}/companies`, icon: Building2 },
  { title: "Brands", url: `${BASE}/brands`, icon: Tag },
  { title: "Landing Page QA", url: `${BASE}/landing-qa`, icon: Globe },
  { title: "Consent QA", url: `${BASE}/consent-qa`, icon: CheckSquare },
  { title: "Vendor Readiness", url: `${BASE}/vendors`, icon: ShieldCheck },
  { title: "Documents", url: `${BASE}/documents`, icon: FileText },
  { title: "Technical Trust", url: `${BASE}/technical`, icon: Network },
  { title: "Issues & Review", url: `${BASE}/issues`, icon: AlertTriangle },
  { title: "AI Copilot", url: `${BASE}/copilot`, icon: Sparkles },
  { title: "API Console", url: `${BASE}/api-console`, icon: Code2 },
  { title: "Settings", url: `${BASE}/settings`, icon: Settings },
];

export function ComplianceSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (u: string, exact?: boolean) =>
    exact ? path === u : path.startsWith(u);

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="px-2 py-1.5">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Product</div>
          <div className="text-sm font-semibold">Compliance Agent</div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url, item.exact)} tooltip={item.title}>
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
