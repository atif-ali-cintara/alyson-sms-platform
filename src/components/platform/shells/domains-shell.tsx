import { PlatformTopbar } from "@/components/platform/platform-topbar";

export function DomainsShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <PlatformTopbar />
      <main className="flex-1 min-w-0 overflow-auto">{children}</main>
    </div>
  );
}
