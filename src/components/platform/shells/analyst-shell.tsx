import { PlatformTopbar } from "@/components/platform/platform-topbar";
import { AnalystSidebar } from "@/components/platform/sidebars/analyst-sidebar";
import { UserProvider } from "@/products/analyst/context/user-context";

export function AnalystShell({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <div className="flex min-h-screen w-full flex-col bg-background">
        <PlatformTopbar />
        <div className="flex flex-1 min-h-0">
          <AnalystSidebar />
          <main className="flex-1 min-w-0 overflow-auto">{children}</main>
        </div>
      </div>
    </UserProvider>
  );
}
