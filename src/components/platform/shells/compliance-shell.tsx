import { PlatformTopbar } from "@/components/platform/platform-topbar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ComplianceSidebar } from "@/components/platform/sidebars/compliance-sidebar";

export function ComplianceShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-col bg-background">
        <PlatformTopbar />
        <div className="flex flex-1 min-h-0">
          <ComplianceSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-10 items-center gap-2 border-b border-border px-3 lg:hidden">
              <SidebarTrigger />
              <span className="text-sm text-muted-foreground">Compliance Agent</span>
            </div>
            <main className="flex-1 min-w-0 overflow-auto">{children}</main>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}
