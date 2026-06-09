import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { PlatformTopbar } from "@/components/platform/platform-topbar";

export const Route = createFileRoute("/_platform")({
  component: PlatformLayout,
});

function PlatformLayout() {
  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col bg-background">
        <PlatformTopbar />
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </AuthGuard>
  );
}
