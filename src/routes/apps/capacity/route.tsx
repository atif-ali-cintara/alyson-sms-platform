import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { CapacityShell } from "@/components/platform/shells/capacity-shell";

export const Route = createFileRoute("/apps/capacity")({
  component: CapacityLayout,
});

function CapacityLayout() {
  return (
    <AuthGuard>
      <CapacityShell>
        <Outlet />
      </CapacityShell>
    </AuthGuard>
  );
}
