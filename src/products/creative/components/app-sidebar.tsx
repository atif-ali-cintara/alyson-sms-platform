import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Trophy, Library, Lightbulb,
  Sparkles, ShieldAlert, Settings, Scale,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import alysonLogo from "@/products/creative/assets/alyson-logo.svg.asset.json";

const nav = [
  { title: "Executive Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Creative Leaderboard", url: "/leaderboard", icon: Trophy },
  { title: "Creative Library", url: "/library", icon: Library },
  { title: "Recommendations", url: "/recommendations", icon: Lightbulb },
  { title: "AI Creative Generator", url: "/generator", icon: Sparkles },
  { title: "TCPA Compliance", url: "/compliance", icon: Scale },
  { title: "Creative Risk Monitoring", url: "/risk", icon: ShieldAlert },
  { title: "Settings / Admin", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-3">
          <img src={alysonLogo.url} alt="Alyson" className="h-8 w-8 shrink-0" />
          <div className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold tracking-tight">Alyson</span>
            <span className="text-xs text-muted-foreground">SMS Creative Optimization</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={path === item.url} tooltip={item.title}>
                    <Link to={item.url}>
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
      <SidebarFooter>
        <div className="px-2 py-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          <div className="font-medium text-foreground">Demo workspace</div>
          <div>Signed in as Admin</div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
