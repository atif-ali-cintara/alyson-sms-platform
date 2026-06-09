import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { AnalystShell } from "@/components/platform/shells/analyst-shell";

export const Route = createFileRoute("/apps/analyst")({
  component: AnalystLayout,
});

function AnalystLayout() {
  return (
    <AuthGuard>
      <AnalystShell>
        <Outlet />
      </AnalystShell>
    </AuthGuard>
  );
}
